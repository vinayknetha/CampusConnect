import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ClipboardList, 
  Plus, 
  Loader2, 
  AlertCircle,
  Eye,
  EyeOff,
  Users,
  CheckCircle2,
  Clock,
  FileText,
  Trash2,
  Send,
  BarChart3,
  MessageSquare,
  Star
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface SurveyQuestion {
  id: string;
  surveyId: string;
  questionText: string;
  questionType: 'text' | 'multiple_choice' | 'rating' | 'yes_no';
  options?: string[] | null;
  isRequired: boolean;
  orderIndex: number;
}

interface Survey {
  id: string;
  title: string;
  description?: string | null;
  createdBy: string;
  isAnonymous: boolean;
  status: 'draft' | 'active' | 'closed';
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt: string;
  updatedAt: string;
  questions: SurveyQuestion[];
  responseCount: number;
  creatorName?: string;
}

interface SurveyAnswer {
  questionId: string;
  answerText?: string;
  selectedOptions?: string[];
  ratingValue?: number;
}

async function fetchSurveys(): Promise<Survey[]> {
  const response = await fetch('/api/surveys');
  if (!response.ok) throw new Error('Failed to fetch surveys');
  return response.json();
}

async function fetchSurvey(id: string): Promise<Survey> {
  const response = await fetch(`/api/surveys/${id}`);
  if (!response.ok) throw new Error('Failed to fetch survey');
  return response.json();
}

async function createSurvey(data: Partial<Survey>): Promise<Survey> {
  const response = await fetch('/api/surveys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create survey');
  return response.json();
}

async function updateSurvey(id: string, data: Partial<Survey>): Promise<Survey> {
  const response = await fetch(`/api/surveys/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update survey');
  return response.json();
}

async function createQuestion(surveyId: string, data: Partial<SurveyQuestion>): Promise<SurveyQuestion> {
  const response = await fetch(`/api/surveys/${surveyId}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create question');
  return response.json();
}

async function deleteQuestion(id: string): Promise<void> {
  const response = await fetch(`/api/surveys/questions/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete question');
}

async function submitResponse(surveyId: string, data: { response: any; answers: SurveyAnswer[] }): Promise<void> {
  const response = await fetch(`/api/surveys/${surveyId}/responses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to submit response');
}

async function checkUserResponse(surveyId: string, userId: string): Promise<boolean> {
  const response = await fetch(`/api/surveys/${surveyId}/my-response?userId=${userId}`);
  if (!response.ok) return false;
  const data = await response.json();
  return data !== null;
}

const statusConfig = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700', icon: FileText },
  active: { label: 'Active', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  closed: { label: 'Closed', color: 'bg-red-100 text-red-700', icon: Clock },
};

export default function SurveysPage() {
  const queryClient = useQueryClient();
  const { currentUser, currentRole } = useStore();
  const [activeTab, setActiveTab] = useState('all');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showRespondDialog, setShowRespondDialog] = useState(false);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [respondAnonymously, setRespondAnonymously] = useState(false);

  // Create survey form state
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newIsAnonymous, setNewIsAnonymous] = useState(false);

  // Add question state
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<'text' | 'multiple_choice' | 'rating' | 'yes_no'>('text');
  const [questionOptions, setQuestionOptions] = useState('');
  const [questionRequired, setQuestionRequired] = useState(true);

  // Response state
  const [answers, setAnswers] = useState<Record<string, SurveyAnswer>>({});

  const isSuperAdmin = currentRole === 'super_admin';

  const { data: surveys = [], isLoading, error } = useQuery({
    queryKey: ['surveys'],
    queryFn: fetchSurveys,
  });

  const createSurveyMutation = useMutation({
    mutationFn: createSurvey,
    onSuccess: (newSurvey) => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      setSelectedSurvey(newSurvey);
      setShowCreateDialog(false);
      setShowAddQuestion(true);
      resetCreateForm();
    },
  });

  const updateSurveyMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Survey> }) => updateSurvey(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
    },
  });

  const createQuestionMutation = useMutation({
    mutationFn: ({ surveyId, data }: { surveyId: string; data: Partial<SurveyQuestion> }) => 
      createQuestion(surveyId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      resetQuestionForm();
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: deleteQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
    },
  });

  const submitResponseMutation = useMutation({
    mutationFn: ({ surveyId, data }: { surveyId: string; data: { response: any; answers: SurveyAnswer[] } }) =>
      submitResponse(surveyId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      setShowRespondDialog(false);
      setSelectedSurvey(null);
      setAnswers({});
    },
  });

  const resetCreateForm = () => {
    setNewTitle('');
    setNewDescription('');
    setNewIsAnonymous(false);
  };

  const resetQuestionForm = () => {
    setQuestionText('');
    setQuestionType('text');
    setQuestionOptions('');
    setQuestionRequired(true);
  };

  const handleCreateSurvey = () => {
    if (!newTitle || !currentUser) return;
    createSurveyMutation.mutate({
      title: newTitle,
      description: newDescription || undefined,
      createdBy: currentUser.id,
      isAnonymous: newIsAnonymous,
      status: 'draft',
    });
  };

  const handleAddQuestion = () => {
    if (!selectedSurvey || !questionText) return;
    
    const options = questionType === 'multiple_choice' 
      ? questionOptions.split('\n').filter(o => o.trim()) 
      : undefined;
    
    createQuestionMutation.mutate({
      surveyId: selectedSurvey.id,
      data: {
        questionText,
        questionType,
        options,
        isRequired: questionRequired,
        orderIndex: selectedSurvey.questions.length,
      },
    });
  };

  const handlePublishSurvey = (survey: Survey) => {
    updateSurveyMutation.mutate({
      id: survey.id,
      data: { status: 'active' },
    });
  };

  const handleCloseSurvey = (survey: Survey) => {
    updateSurveyMutation.mutate({
      id: survey.id,
      data: { status: 'closed' },
    });
  };

  const handleSubmitResponse = () => {
    if (!selectedSurvey || !currentUser) return;
    
    const answerList = Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      ...answer,
    }));
    
    submitResponseMutation.mutate({
      surveyId: selectedSurvey.id,
      data: {
        response: {
          respondentId: respondAnonymously ? null : currentUser.id,
          isAnonymous: respondAnonymously,
        },
        answers: answerList,
      },
    });
  };

  const updateAnswer = (questionId: string, answer: Partial<SurveyAnswer>) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: { ...prev[questionId], ...answer },
    }));
  };

  const filteredSurveys = surveys.filter(s => {
    if (activeTab === 'all') return true;
    if (activeTab === 'active') return s.status === 'active';
    if (activeTab === 'my') return s.createdBy === currentUser?.id;
    return true;
  });

  const activeSurveys = surveys.filter(s => s.status === 'active');
  const mySurveys = surveys.filter(s => s.createdBy === currentUser?.id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h3 className="font-semibold text-lg mb-1">Failed to Load Surveys</h3>
        <p className="text-sm text-muted-foreground">Please try refreshing the page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Surveys</h1>
          <p className="text-muted-foreground">
            {isSuperAdmin 
              ? 'Create and manage surveys, view responses'
              : 'Participate in surveys and share your feedback'
            }
          </p>
        </div>
        {isSuperAdmin && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="create-survey-btn">
                <Plus className="w-4 h-4" /> Create Survey
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Survey</DialogTitle>
                <DialogDescription>
                  Create a survey to collect feedback from users
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="survey-title">Survey Title</Label>
                  <Input 
                    id="survey-title"
                    placeholder="e.g., Campus Satisfaction Survey"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    data-testid="input-survey-title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="survey-desc">Description (Optional)</Label>
                  <Textarea 
                    id="survey-desc"
                    placeholder="Brief description of the survey..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    data-testid="input-survey-description"
                  />
                </div>
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {newIsAnonymous ? (
                      <EyeOff className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <Eye className="w-5 h-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-medium">
                        {newIsAnonymous ? 'Anonymous Responses' : 'Identified Responses'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {newIsAnonymous 
                          ? 'Respondent names will be hidden'
                          : 'You can see who responded'
                        }
                      </p>
                    </div>
                  </div>
                  <Switch 
                    checked={newIsAnonymous}
                    onCheckedChange={setNewIsAnonymous}
                    data-testid="toggle-anonymous"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreateSurvey}
                  disabled={!newTitle || createSurveyMutation.isPending}
                  data-testid="submit-survey-btn"
                >
                  {createSurveyMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create & Add Questions
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Surveys</p>
                <p className="text-2xl font-bold">{surveys.length}</p>
              </div>
              <ClipboardList className="w-8 h-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Surveys</p>
                <p className="text-2xl font-bold">{activeSurveys.length}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Responses</p>
                <p className="text-2xl font-bold">
                  {surveys.reduce((sum, s) => sum + s.responseCount, 0)}
                </p>
              </div>
              <MessageSquare className="w-8 h-8 text-blue-500/60" />
            </div>
          </CardContent>
        </Card>
        {isSuperAdmin && (
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">My Surveys</p>
                  <p className="text-2xl font-bold">{mySurveys.length}</p>
                </div>
                <Users className="w-8 h-8 text-amber-500/60" />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Surveys</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          {isSuperAdmin && <TabsTrigger value="my">My Surveys</TabsTrigger>}
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {filteredSurveys.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardList className="w-12 h-12 text-muted-foreground/40 mb-4" />
              <h3 className="font-semibold text-lg mb-1">No Surveys Found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {activeTab === 'active' 
                  ? 'No active surveys at the moment'
                  : 'No surveys have been created yet'
                }
              </p>
              {isSuperAdmin && (
                <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
                  <Plus className="w-4 h-4" /> Create Survey
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredSurveys.map(survey => {
                const StatusIcon = statusConfig[survey.status].icon;
                const canRespond = survey.status === 'active';
                const isCreator = survey.createdBy === currentUser?.id;

                return (
                  <Card key={survey.id} className="hover:shadow-md transition-shadow" data-testid={`survey-card-${survey.id}`}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={cn("text-xs", statusConfig[survey.status].color)}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {statusConfig[survey.status].label}
                            </Badge>
                            {survey.isAnonymous && (
                              <Badge variant="outline" className="text-xs">
                                <EyeOff className="w-3 h-3 mr-1" />
                                Anonymous
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-lg">{survey.title}</CardTitle>
                          {survey.description && (
                            <CardDescription className="mt-1 line-clamp-2">
                              {survey.description}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-3">
                      <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                        <span>{survey.questions.length} questions</span>
                        <span>{survey.responseCount} responses</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Created by {survey.creatorName} on {format(new Date(survey.createdAt), 'MMM d, yyyy')}
                      </p>
                    </CardContent>
                    <CardFooter className="pt-0 gap-2">
                      {canRespond && !isCreator && (
                        <Button 
                          size="sm" 
                          className="flex-1 gap-1"
                          onClick={() => {
                            setSelectedSurvey(survey);
                            setRespondAnonymously(survey.isAnonymous);
                            setShowRespondDialog(true);
                          }}
                          data-testid={`respond-survey-${survey.id}`}
                        >
                          <Send className="w-3 h-3" /> Respond
                        </Button>
                      )}
                      {isSuperAdmin && isCreator && (
                        <>
                          {survey.status === 'draft' && (
                            <>
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="flex-1 gap-1"
                                onClick={() => {
                                  setSelectedSurvey(survey);
                                  setShowAddQuestion(true);
                                }}
                              >
                                <Plus className="w-3 h-3" /> Add Questions
                              </Button>
                              <Button 
                                size="sm"
                                className="flex-1 gap-1"
                                onClick={() => handlePublishSurvey(survey)}
                                disabled={survey.questions.length === 0}
                              >
                                <CheckCircle2 className="w-3 h-3" /> Publish
                              </Button>
                            </>
                          )}
                          {survey.status === 'active' && (
                            <>
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="flex-1 gap-1"
                                onClick={() => {
                                  setSelectedSurvey(survey);
                                  setShowResultsDialog(true);
                                }}
                              >
                                <BarChart3 className="w-3 h-3" /> Results
                              </Button>
                              <Button 
                                size="sm"
                                variant="destructive"
                                className="flex-1 gap-1"
                                onClick={() => handleCloseSurvey(survey)}
                              >
                                <Clock className="w-3 h-3" /> Close
                              </Button>
                            </>
                          )}
                          {survey.status === 'closed' && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="flex-1 gap-1"
                              onClick={() => {
                                setSelectedSurvey(survey);
                                setShowResultsDialog(true);
                              }}
                            >
                              <BarChart3 className="w-3 h-3" /> View Results
                            </Button>
                          )}
                        </>
                      )}
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Questions Dialog */}
      <Dialog open={showAddQuestion} onOpenChange={(open) => {
        setShowAddQuestion(open);
        if (!open) setSelectedSurvey(null);
      }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Questions to Survey</DialogTitle>
            <DialogDescription>
              {selectedSurvey?.title}
            </DialogDescription>
          </DialogHeader>

          {selectedSurvey && (
            <div className="space-y-4">
              {/* Existing Questions */}
              {selectedSurvey.questions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Current Questions</h4>
                  {selectedSurvey.questions.map((q, i) => (
                    <div key={q.id} className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                      <span className="text-sm font-medium text-muted-foreground">{i + 1}.</span>
                      <span className="flex-1 text-sm">{q.questionText}</span>
                      <Badge variant="outline" className="text-xs">
                        {q.questionType.replace('_', ' ')}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive"
                        onClick={() => deleteQuestionMutation.mutate(q.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add New Question Form */}
              <div className="border rounded-lg p-4 space-y-4">
                <h4 className="text-sm font-medium">Add New Question</h4>
                <div className="space-y-2">
                  <Label>Question Text</Label>
                  <Textarea
                    placeholder="Enter your question..."
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    data-testid="input-question-text"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Question Type</Label>
                    <Select value={questionType} onValueChange={(v) => setQuestionType(v as any)}>
                      <SelectTrigger data-testid="select-question-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text">Text Response</SelectItem>
                        <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                        <SelectItem value="rating">Rating (1-5)</SelectItem>
                        <SelectItem value="yes_no">Yes/No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch 
                      id="required"
                      checked={questionRequired}
                      onCheckedChange={setQuestionRequired}
                    />
                    <Label htmlFor="required">Required</Label>
                  </div>
                </div>
                {questionType === 'multiple_choice' && (
                  <div className="space-y-2">
                    <Label>Options (one per line)</Label>
                    <Textarea
                      placeholder="Option 1&#10;Option 2&#10;Option 3"
                      value={questionOptions}
                      onChange={(e) => setQuestionOptions(e.target.value)}
                      data-testid="input-question-options"
                    />
                  </div>
                )}
                <Button 
                  onClick={handleAddQuestion}
                  disabled={!questionText || createQuestionMutation.isPending}
                  className="w-full"
                  data-testid="add-question-btn"
                >
                  {createQuestionMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Add Question
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddQuestion(false)}>
              Done
            </Button>
            {selectedSurvey?.status === 'draft' && selectedSurvey.questions.length > 0 && (
              <Button onClick={() => handlePublishSurvey(selectedSurvey)}>
                Publish Survey
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Respond to Survey Dialog */}
      <Dialog open={showRespondDialog} onOpenChange={(open) => {
        setShowRespondDialog(open);
        if (!open) {
          setSelectedSurvey(null);
          setAnswers({});
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedSurvey?.title}</DialogTitle>
            <DialogDescription>
              {selectedSurvey?.description || 'Please answer all questions below'}
            </DialogDescription>
          </DialogHeader>

          {selectedSurvey && (
            <div className="space-y-6 py-4">
              {/* Anonymous toggle if survey allows */}
              {selectedSurvey.isAnonymous && (
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {respondAnonymously ? (
                      <EyeOff className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <Eye className="w-5 h-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-medium">
                        {respondAnonymously ? 'Responding Anonymously' : 'Responding with Identity'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {respondAnonymously 
                          ? 'Your name will not be attached to your response'
                          : 'Your name will be visible to the survey creator'
                        }
                      </p>
                    </div>
                  </div>
                  <Switch 
                    checked={respondAnonymously}
                    onCheckedChange={setRespondAnonymously}
                  />
                </div>
              )}

              {/* Questions */}
              {selectedSurvey.questions.map((q, i) => (
                <div key={q.id} className="space-y-3">
                  <div className="flex items-start gap-2">
                    <span className="text-sm font-bold text-primary">{i + 1}.</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {q.questionText}
                        {q.isRequired && <span className="text-destructive ml-1">*</span>}
                      </p>
                    </div>
                  </div>

                  {q.questionType === 'text' && (
                    <Textarea
                      placeholder="Type your answer..."
                      value={answers[q.id]?.answerText || ''}
                      onChange={(e) => updateAnswer(q.id, { answerText: e.target.value })}
                      data-testid={`answer-${q.id}`}
                    />
                  )}

                  {q.questionType === 'multiple_choice' && q.options && (
                    <RadioGroup
                      value={answers[q.id]?.selectedOptions?.[0] || ''}
                      onValueChange={(v) => updateAnswer(q.id, { selectedOptions: [v] })}
                    >
                      {q.options.map((opt, optI) => (
                        <div key={optI} className="flex items-center space-x-2">
                          <RadioGroupItem value={opt} id={`${q.id}-${optI}`} />
                          <Label htmlFor={`${q.id}-${optI}`}>{opt}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}

                  {q.questionType === 'rating' && (
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <Button
                          key={rating}
                          type="button"
                          variant={answers[q.id]?.ratingValue === rating ? 'default' : 'outline'}
                          size="icon"
                          className="w-10 h-10"
                          onClick={() => updateAnswer(q.id, { ratingValue: rating })}
                        >
                          <Star className={cn(
                            "w-5 h-5",
                            answers[q.id]?.ratingValue && answers[q.id].ratingValue! >= rating 
                              ? "fill-current" 
                              : ""
                          )} />
                        </Button>
                      ))}
                    </div>
                  )}

                  {q.questionType === 'yes_no' && (
                    <RadioGroup
                      value={answers[q.id]?.answerText || ''}
                      onValueChange={(v) => updateAnswer(q.id, { answerText: v })}
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id={`${q.id}-yes`} />
                        <Label htmlFor={`${q.id}-yes`}>Yes</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no" id={`${q.id}-no`} />
                        <Label htmlFor={`${q.id}-no`}>No</Label>
                      </div>
                    </RadioGroup>
                  )}
                </div>
              ))}

              {/* Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>{Object.keys(answers).length} / {selectedSurvey.questions.length}</span>
                </div>
                <Progress 
                  value={(Object.keys(answers).length / selectedSurvey.questions.length) * 100} 
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRespondDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitResponse}
              disabled={submitResponseMutation.isPending}
              data-testid="submit-response-btn"
            >
              {submitResponseMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Submit Response
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Results Dialog */}
      <Dialog open={showResultsDialog} onOpenChange={(open) => {
        setShowResultsDialog(open);
        if (!open) setSelectedSurvey(null);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Survey Results</DialogTitle>
            <DialogDescription>
              {selectedSurvey?.title} - {selectedSurvey?.responseCount} responses
            </DialogDescription>
          </DialogHeader>

          {selectedSurvey && (
            <div className="space-y-4 py-4">
              <div className="text-center text-muted-foreground py-8">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Detailed analytics coming soon</p>
                <p className="text-sm">View individual responses in the database</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResultsDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
