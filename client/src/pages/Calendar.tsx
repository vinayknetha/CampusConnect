import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Book,
  Sun
} from "lucide-react";
import { format, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isSameDay, isToday, addWeeks, addMonths, subMonths, subWeeks, eachDayOfInterval, getDay } from "date-fns";

interface CalendarEvent {
  id: string;
  type: 'holiday' | 'class' | 'event';
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  building?: string;
  courseCode?: string;
  courseName?: string;
  meetingType?: string;
  facultyName?: string;
  isAllDay: boolean;
  color?: string;
}

type ViewMode = 'day' | '3day' | 'week' | 'month';

const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const hour = i.toString().padStart(2, '0');
  return `${hour}:00`;
});

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function CalendarPage() {
  const { currentUser, currentRole } = useStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('week');

  const dateRange = useMemo(() => {
    switch (viewMode) {
      case 'day': {
        const dayStart = new Date(currentDate);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(currentDate);
        dayEnd.setHours(23, 59, 59, 999);
        return {
          start: dayStart,
          end: dayEnd,
          days: [new Date(currentDate)],
        };
      }
      case '3day': {
        const threeDayStart = new Date(currentDate);
        threeDayStart.setHours(0, 0, 0, 0);
        const threeDayEnd = addDays(threeDayStart, 2);
        threeDayEnd.setHours(23, 59, 59, 999);
        return {
          start: threeDayStart,
          end: threeDayEnd,
          days: [new Date(threeDayStart), addDays(threeDayStart, 1), addDays(threeDayStart, 2)],
        };
      }
      case 'week': {
        const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
        const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
        return {
          start: weekStart,
          end: weekEnd,
          days: eachDayOfInterval({ start: weekStart, end: weekEnd }),
        };
      }
      case 'month': {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(currentDate);
        const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
        const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
        return {
          start: calendarStart,
          end: calendarEnd,
          days: eachDayOfInterval({ start: calendarStart, end: calendarEnd }),
        };
      }
    }
  }, [currentDate, viewMode]);

  const calendarEndpoint = currentRole === 'faculty' ? '/api/calendar/faculty' : '/api/calendar/student';

  const { data: events = [], isLoading } = useQuery<CalendarEvent[]>({
    queryKey: ['calendar-events', calendarEndpoint, dateRange.start.toISOString(), dateRange.end.toISOString()],
    queryFn: async () => {
      const response = await fetch(
        `${calendarEndpoint}?start=${dateRange.start.toISOString()}&end=${dateRange.end.toISOString()}`,
        {
          headers: {
            'X-User-Id': currentUser?.id || '',
            'X-User-Role': currentRole || '',
          },
        }
      );
      if (!response.ok) throw new Error('Failed to fetch calendar events');
      return response.json();
    },
    enabled: !!currentUser && (currentRole === 'faculty' || currentRole === 'student'),
  });

  const handlePrevious = () => {
    switch (viewMode) {
      case 'day':
        setCurrentDate(prev => addDays(prev, -1));
        break;
      case '3day':
        setCurrentDate(prev => addDays(prev, -3));
        break;
      case 'week':
        setCurrentDate(prev => subWeeks(prev, 1));
        break;
      case 'month':
        setCurrentDate(prev => subMonths(prev, 1));
        break;
    }
  };

  const handleNext = () => {
    switch (viewMode) {
      case 'day':
        setCurrentDate(prev => addDays(prev, 1));
        break;
      case '3day':
        setCurrentDate(prev => addDays(prev, 3));
        break;
      case 'week':
        setCurrentDate(prev => addWeeks(prev, 1));
        break;
      case 'month':
        setCurrentDate(prev => addMonths(prev, 1));
        break;
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return events.filter(e => e.date === dateStr);
  };

  const getEventPosition = (event: CalendarEvent) => {
    if (!event.startTime || !event.endTime) return null;
    const [startHour, startMin] = event.startTime.split(':').map(Number);
    const [endHour, endMin] = event.endTime.split(':').map(Number);
    const top = (startHour + startMin / 60) * 60;
    const height = ((endHour + endMin / 60) - (startHour + startMin / 60)) * 60;
    return { top, height: Math.max(height, 30) };
  };

  const getHeaderTitle = () => {
    switch (viewMode) {
      case 'day':
        return format(currentDate, 'EEEE, MMMM d, yyyy');
      case '3day':
        return `${format(dateRange.start, 'MMM d')} - ${format(dateRange.end, 'MMM d, yyyy')}`;
      case 'week':
        return `${format(dateRange.start, 'MMM d')} - ${format(dateRange.end, 'MMM d, yyyy')}`;
      case 'month':
        return format(currentDate, 'MMMM yyyy');
    }
  };

  const renderEventBadge = (event: CalendarEvent, compact = false) => {
    const baseClasses = compact ? "text-xs px-1.5 py-0.5" : "text-sm px-2 py-1";
    
    if (event.type === 'holiday') {
      return (
        <div 
          key={event.id}
          className={`${baseClasses} rounded bg-red-100 text-red-800 border border-red-200 flex items-center gap-1`}
          data-testid={`event-holiday-${event.id}`}
        >
          <Sun className="h-3 w-3" />
          <span className="truncate">{event.title}</span>
        </div>
      );
    }
    
    return (
      <div 
        key={event.id}
        className={`${baseClasses} rounded flex flex-col`}
        style={{ 
          backgroundColor: event.color ? `${event.color}20` : '#6366f120',
          color: event.color || '#6366f1',
          border: `1px solid ${event.color || '#6366f1'}40`
        }}
        data-testid={`event-class-${event.id}`}
      >
        <div className="flex items-center gap-1">
          <Book className="h-3 w-3 flex-shrink-0" />
          <span className="truncate font-medium">{event.title}</span>
          {!compact && event.startTime && (
            <span className="text-xs opacity-75">{event.startTime}</span>
          )}
        </div>
        {!compact && event.facultyName && currentRole === 'student' && (
          <span className="text-xs opacity-75 truncate pl-4">{event.facultyName}</span>
        )}
      </div>
    );
  };

  const renderTimeGridView = (days: Date[]) => {
    const columnWidth = days.length === 1 ? 'w-full' : days.length === 3 ? 'w-1/3' : 'w-[14.28%]';
    
    return (
      <div className="flex flex-col h-full">
        <div className="flex border-b sticky top-0 bg-background z-10">
          <div className="w-16 flex-shrink-0" />
          {days.map((day, idx) => (
            <div 
              key={idx} 
              className={`${columnWidth} text-center py-3 border-l ${isToday(day) ? 'bg-primary/5' : ''}`}
            >
              <div className="text-xs text-muted-foreground uppercase">{DAY_NAMES[getDay(day)]}</div>
              <div className={`text-lg font-semibold ${isToday(day) ? 'text-primary' : ''}`}>
                {format(day, 'd')}
              </div>
              {getEventsForDate(day).filter(e => e.isAllDay).map(event => (
                <div key={event.id} className="mx-1 mt-1">
                  {renderEventBadge(event, true)}
                </div>
              ))}
            </div>
          ))}
        </div>
        
        <ScrollArea className="flex-1">
          <div className="flex relative" style={{ height: '1440px' }}>
            <div className="w-16 flex-shrink-0 border-r">
              {TIME_SLOTS.map((time, idx) => (
                <div 
                  key={time}
                  className="h-[60px] text-xs text-muted-foreground pr-2 text-right"
                  style={{ paddingTop: idx === 0 ? '0' : '0' }}
                >
                  {time}
                </div>
              ))}
            </div>
            
            {days.map((day, dayIdx) => (
              <div key={dayIdx} className={`${columnWidth} border-l relative`}>
                {TIME_SLOTS.map((_, hourIdx) => (
                  <div 
                    key={hourIdx}
                    className={`h-[60px] border-b border-dashed ${isToday(day) ? 'bg-primary/5' : ''}`}
                  />
                ))}
                
                {getEventsForDate(day)
                  .filter(e => !e.isAllDay && e.startTime)
                  .map(event => {
                    const pos = getEventPosition(event);
                    if (!pos) return null;
                    return (
                      <div
                        key={event.id}
                        className="absolute left-1 right-1 rounded-md p-1 overflow-hidden border cursor-pointer hover:shadow-md transition-shadow"
                        style={{
                          top: `${pos.top}px`,
                          height: `${pos.height}px`,
                          backgroundColor: event.color ? `${event.color}20` : '#6366f120',
                          borderColor: event.color || '#6366f1',
                        }}
                        data-testid={`event-block-${event.id}`}
                      >
                        <div className="text-xs font-semibold truncate" style={{ color: event.color || '#6366f1' }}>
                          {event.title}
                        </div>
                        {pos.height > 40 && (
                          <div className="text-xs text-muted-foreground truncate">
                            {event.startTime} - {event.endTime}
                          </div>
                        )}
                        {pos.height > 60 && event.facultyName && currentRole === 'student' && (
                          <div className="text-xs text-muted-foreground truncate">
                            {event.facultyName}
                          </div>
                        )}
                        {pos.height > 80 && event.location && (
                          <div className="text-xs text-muted-foreground truncate flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {event.building ? `${event.building} - ${event.location}` : event.location}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    );
  };

  const renderMonthView = () => {
    const weeks: Date[][] = [];
    for (let i = 0; i < dateRange.days.length; i += 7) {
      weeks.push(dateRange.days.slice(i, i + 7));
    }
    
    return (
      <div className="flex flex-col h-full">
        <div className="grid grid-cols-7 border-b">
          {DAY_NAMES.map(day => (
            <div key={day} className="text-center py-2 text-sm font-medium text-muted-foreground uppercase">
              {day}
            </div>
          ))}
        </div>
        
        <div className="flex-1 grid grid-rows-[repeat(auto-fill,minmax(100px,1fr))]">
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="grid grid-cols-7 border-b">
              {week.map((day, dayIdx) => {
                const dayEvents = getEventsForDate(day);
                const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                
                return (
                  <div 
                    key={dayIdx}
                    className={`min-h-[100px] p-1 border-r last:border-r-0 ${
                      !isCurrentMonth ? 'bg-muted/30' : ''
                    } ${isToday(day) ? 'bg-primary/5' : ''}`}
                    data-testid={`calendar-day-${format(day, 'yyyy-MM-dd')}`}
                  >
                    <div className={`text-sm font-medium mb-1 ${
                      isToday(day) 
                        ? 'bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center' 
                        : !isCurrentMonth ? 'text-muted-foreground' : ''
                    }`}>
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-0.5 overflow-hidden">
                      {dayEvents.slice(0, 3).map(event => renderEventBadge(event, true))}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-muted-foreground px-1">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (!currentUser || (currentRole !== 'faculty' && currentRole !== 'student')) {
    return (
      <div className="flex items-center justify-center h-full">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-muted-foreground text-center">
              Calendar is available for Faculty and Student roles only.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-6" data-testid="calendar-page">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Calendar</h1>
          </div>
          <Badge variant="outline" className="capitalize">
            {currentRole}
          </Badge>
        </div>
        
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
          <TabsList>
            <TabsTrigger value="day" data-testid="view-day">Day</TabsTrigger>
            <TabsTrigger value="3day" data-testid="view-3day">3 Day</TabsTrigger>
            <TabsTrigger value="week" data-testid="view-week">Week</TabsTrigger>
            <TabsTrigger value="month" data-testid="view-month">Month</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handlePrevious} data-testid="btn-previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleNext} data-testid="btn-next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={handleToday} data-testid="btn-today">
            Today
          </Button>
        </div>
        
        <h2 className="text-xl font-semibold" data-testid="calendar-header">
          {getHeaderTitle()}
        </h2>
        
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-red-500" />
            <span>Holiday</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: currentRole === 'faculty' ? '#6366f1' : '#10b981' }} />
            <span>Class</span>
          </div>
        </div>
      </div>

      <Card className="flex-1 overflow-hidden">
        <CardContent className="p-0 h-full">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : viewMode === 'month' ? (
            renderMonthView()
          ) : (
            renderTimeGridView(dateRange.days)
          )}
        </CardContent>
      </Card>

      {events.length === 0 && !isLoading && (
        <div className="mt-4 text-center text-muted-foreground">
          <p>No events scheduled for this period.</p>
          {currentRole === 'faculty' && (
            <p className="text-sm mt-1">Add class schedules to your courses to see them here.</p>
          )}
          {currentRole === 'student' && (
            <p className="text-sm mt-1">Enroll in courses with scheduled classes to see them here.</p>
          )}
        </div>
      )}
    </div>
  );
}
