import React, { useState, useEffect } from 'react';
import { CalendarTask } from '../types';
import { CalendarDays, Plus, Trash2, Clock, CheckCircle2, AlertCircle, Play, MoreVertical, X, Calendar as CalendarIcon, Filter, Search, Tag, PenLine } from 'lucide-react';

interface ContentCalendarProps {
    onEdit?: (topic: string) => void;
}

const ContentCalendar: React.FC<ContentCalendarProps> = ({ onEdit }) => {
  const [tasks, setTasks] = useState<CalendarTask[]>([]);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CalendarTask | null>(null);
  
  // Filter State
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [formData, setFormData] = useState<Partial<CalendarTask>>({
    title: '',
    status: 'idea',
    priority: 'medium',
    tag: 'General',
    description: '',
    dueDate: ''
  });

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem('te_calendar_tasks');
    if (saved) {
      try { setTasks(JSON.parse(saved)); } catch (e) { console.error(e); }
    } else {
      // Seed Data
      setTasks([
        { id: '1', title: 'Guide to AI Agents', status: 'published', priority: 'high', tag: 'Tech', dueDate: '2024-12-01', description: 'Comprehensive guide covering autonomous agents.' },
        { id: '2', title: 'Top 10 Crypto Trends', status: 'review', priority: 'medium', tag: 'Finance', dueDate: '2024-11-20', description: 'Listicle about upcoming coins.' },
        { id: '3', title: 'Sustainable Energy 2025', status: 'drafting', priority: 'low', tag: 'Green', dueDate: '2024-11-25', description: '' },
      ]);
    }
  }, []);

  const saveTasks = (newTasks: CalendarTask[]) => {
    setTasks(newTasks);
    localStorage.setItem('te_calendar_tasks', JSON.stringify(newTasks));
  };

  const openModal = (task?: CalendarTask) => {
      if (task) {
          setEditingTask(task);
          setFormData(task);
      } else {
          setEditingTask(null);
          setFormData({
            title: '',
            status: 'idea',
            priority: 'medium',
            tag: 'General',
            description: '',
            dueDate: new Date().toISOString().split('T')[0]
          });
      }
      setIsModalOpen(true);
  };

  const handleSaveTask = () => {
      if (!formData.title) return;

      if (editingTask) {
          // Update existing
          const updated = tasks.map(t => t.id === editingTask.id ? { ...t, ...formData } as CalendarTask : t);
          saveTasks(updated);
      } else {
          // Create new
          const newTask: CalendarTask = {
              ...formData as CalendarTask,
              id: Date.now().toString(),
          };
          saveTasks([...tasks, newTask]);
      }
      setIsModalOpen(false);
  };

  const deleteTask = (id: string) => {
    if(confirm("Delete this task?")) {
        saveTasks(tasks.filter(t => t.id !== id));
    }
  };

  // Drag and Drop Logic
  const onDragStart = (e: React.DragEvent, id: string) => {
      e.dataTransfer.setData("taskId", id);
  };

  const onDragOver = (e: React.DragEvent) => {
      e.preventDefault();
  };

  const onDrop = (e: React.DragEvent, status: CalendarTask['status']) => {
      const id = e.dataTransfer.getData("taskId");
      const updated = tasks.map(t => t.id === id ? { ...t, status } : t);
      saveTasks(updated);
  };

  const getPriorityColor = (p: string) => {
    if (p === 'high') return 'bg-red-500/20 text-red-400 border-red-500/30';
    if (p === 'medium') return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  };

  const isOverdue = (dateStr?: string) => {
      if (!dateStr) return false;
      return new Date(dateStr) < new Date() && new Date(dateStr).toDateString() !== new Date().toDateString();
  };

  const columns: { id: CalendarTask['status']; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'idea', label: 'Ideation', icon: <AlertCircle className="w-4 h-4" />, color: 'border-slate-600' },
    { id: 'drafting', label: 'In Progress', icon: <Clock className="w-4 h-4" />, color: 'border-blue-600' },
    { id: 'review', label: 'Review', icon: <CalendarDays className="w-4 h-4" />, color: 'border-yellow-600' },
    { id: 'published', label: 'Published', icon: <CheckCircle2 className="w-4 h-4" />, color: 'border-emerald-600' },
  ];

  const filteredTasks = tasks.filter(t => {
      const matchPriority = filterPriority === 'all' || t.priority === filterPriority;
      const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.tag.toLowerCase().includes(searchQuery.toLowerCase());
      return matchPriority && matchSearch;
  });

  return (
    <div className="p-8 h-screen flex flex-col pb-24 relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
           <h2 className="text-3xl font-bold text-white flex items-center gap-3">
             <CalendarDays className="w-8 h-8 text-indigo-400" /> Content Workflow
           </h2>
           <p className="text-slate-400 text-sm mt-1">Manage your editorial pipeline. Drag cards to update status.</p>
        </div>
        
        <div className="flex flex-wrap gap-2 items-center">
            {/* Search */}
            <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input 
                    type="text" 
                    placeholder="Search tasks..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:border-indigo-500 outline-none w-48"
                />
            </div>

            {/* Filter */}
            <div className="relative">
                <Filter className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <select 
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-8 py-2 text-sm text-white focus:border-indigo-500 outline-none appearance-none cursor-pointer"
                >
                    <option value="all">All Priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
            </div>

            <button 
              onClick={() => openModal()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg flex items-center gap-2 font-bold transition-colors text-sm shadow-lg shadow-indigo-900/20"
            >
              <Plus className="w-4 h-4" /> New Task
            </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 grid grid-cols-4 gap-4 overflow-hidden min-h-0">
        {columns.map(col => (
          <div 
            key={col.id} 
            className="flex flex-col h-full rounded-xl bg-slate-900/50 border border-slate-800"
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, col.id)}
          >
            {/* Column Header */}
            <div className={`p-3 border-t-4 ${col.color} bg-slate-800 rounded-t-xl flex items-center justify-between`}>
               <h3 className="font-bold text-slate-200 flex items-center gap-2 text-sm">
                 {col.icon} {col.label}
               </h3>
               <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded-full text-slate-400 font-mono">
                  {filteredTasks.filter(t => t.status === col.id).length}
               </span>
            </div>
            
            {/* Drop Zone */}
            <div className="p-3 flex-1 overflow-y-auto custom-scrollbar space-y-3 bg-slate-900/30">
                {filteredTasks.filter(t => t.status === col.id).map(task => (
                    <div 
                        key={task.id} 
                        draggable
                        onDragStart={(e) => onDragStart(e, task.id)}
                        className="bg-slate-800 border border-slate-700 p-4 rounded-lg shadow-sm hover:border-indigo-500/50 hover:shadow-indigo-500/10 transition-all group cursor-grab active:cursor-grabbing relative"
                    >
                        {/* Task Header */}
                        <div className="flex justify-between items-start mb-2">
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${getPriorityColor(task.priority)}`}>
                                {task.priority}
                            </span>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => openModal(task)} className="text-slate-500 hover:text-white p-1 rounded hover:bg-slate-700">
                                    <PenLine className="w-3 h-3" />
                                </button>
                                <button onClick={() => deleteTask(task.id)} className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-slate-700">
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </div>
                        </div>

                        {/* Task Content */}
                        <h4 className="text-white font-medium text-sm mb-1 leading-snug">{task.title}</h4>
                        {task.tag && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 mb-2">
                                <Tag className="w-3 h-3" /> {task.tag}
                            </span>
                        )}
                        
                        {/* Task Footer */}
                        <div className="mt-3 pt-3 border-t border-slate-700/50 flex items-center justify-between">
                            <div className={`flex items-center gap-1 text-[10px] font-medium ${isOverdue(task.dueDate) && task.status !== 'published' ? 'text-red-400' : 'text-slate-500'}`}>
                                <CalendarIcon className="w-3 h-3" />
                                {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : 'No Date'}
                            </div>

                            {/* Launch Action */}
                            {onEdit && (
                                <button 
                                    onClick={() => onEdit(task.title)}
                                    className="text-[10px] flex items-center gap-1 text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 px-2 py-1 rounded transition-colors"
                                    title="Open in Content Studio"
                                >
                                    <Play className="w-3 h-3" /> Launch
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Edit/Create Modal */}
      {isModalOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-slate-800 border border-slate-700 w-full max-w-md rounded-xl shadow-2xl overflow-hidden">
                  <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900">
                      <h3 className="text-white font-bold">{editingTask ? 'Edit Task' : 'New Content Task'}</h3>
                      <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white"><X className="w-5 h-5" /></button>
                  </div>
                  
                  <div className="p-6 space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Title</label>
                          <input 
                              type="text" 
                              value={formData.title} 
                              onChange={(e) => setFormData({...formData, title: e.target.value})}
                              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500"
                              placeholder="e.g. AI Trends 2025"
                          />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Status</label>
                            <select 
                                value={formData.status}
                                onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500 text-sm"
                            >
                                <option value="idea">Ideation</option>
                                <option value="drafting">In Progress</option>
                                <option value="review">Review</option>
                                <option value="published">Published</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Priority</label>
                            <select 
                                value={formData.priority}
                                onChange={(e) => setFormData({...formData, priority: e.target.value as any})}
                                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500 text-sm"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                           <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Due Date</label>
                                <input 
                                    type="date" 
                                    value={formData.dueDate} 
                                    onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500 text-sm"
                                />
                           </div>
                           <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tag</label>
                                <input 
                                    type="text" 
                                    value={formData.tag} 
                                    onChange={(e) => setFormData({...formData, tag: e.target.value})}
                                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500 text-sm"
                                    placeholder="e.g. Blog"
                                />
                           </div>
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Description</label>
                          <textarea 
                              value={formData.description} 
                              onChange={(e) => setFormData({...formData, description: e.target.value})}
                              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500 text-sm h-24 resize-none"
                              placeholder="Brief notes..."
                          />
                      </div>
                  </div>

                  <div className="p-4 border-t border-slate-700 bg-slate-900 flex justify-end gap-2">
                      <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-400 hover:text-white text-sm font-medium">Cancel</button>
                      <button onClick={handleSaveTask} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold">
                          {editingTask ? 'Save Changes' : 'Create Task'}
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default ContentCalendar;