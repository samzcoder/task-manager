"use client";

import React, { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';

// --- Tipos de Datos ---
type Project = { id: number; name: string; };
type Task = { id: number; content: string; status: 'todo' | 'inprogress' | 'done'; project_id: number; };
type ColumnId = 'todo' | 'inprogress' | 'done';

// --- Icono de Papelera ---
const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.067-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
);


// --- Sub-componente para cada Tarea (Draggable) ---
function TaskCard({ task, isOverlay, onDelete }: { task: Task, isOverlay?: boolean, onDelete: (id: number) => void }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, data: { type: 'Task', task } });
    const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
    
    if (isOverlay) {
        return (
            <div className="bg-zinc-700 p-4 rounded-lg border border-zinc-600 cursor-grabbing shadow-2xl">
                <p className="text-white">{task.content}</p>
            </div>
        );
    }

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="bg-zinc-800 p-4 rounded-lg border border-zinc-700 cursor-grab flex justify-between items-center group">
            <p className="text-gray-300">{task.content}</p>
            <button onClick={() => onDelete(task.id)} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <TrashIcon />
            </button>
        </div>
    );
}

// --- Sub-componente para cada Columna (Droppable) ---
function Column({ id, title, tasks, onDeleteTask }: { id: ColumnId, title: string, tasks: Task[], onDeleteTask: (id: number) => void }) {
    const { setNodeRef } = useDroppable({ id });

    return (
        <div ref={setNodeRef} className="bg-zinc-900/50 p-4 rounded-xl flex flex-col">
            <h3 className="font-bold text-white text-xl mb-4 capitalize">{title}</h3>
            <SortableContext id={id} items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-4 min-h-[200px] flex-grow">
                    {tasks.map(task => <TaskCard key={task.id} task={task} onDelete={onDeleteTask} />)}
                </div>
            </SortableContext>
        </div>
    );
}

// --- Componente para el Tablero Kanban ---
function KanbanBoard({ project, onTasksUpdate }: { project: Project, onTasksUpdate: () => void }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskContent, setNewTaskContent] = useState('');
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 }}));

  const fetchTasks = async () => {
    try {
        const response = await fetch(`/api/tasks?projectId=${project.id}`);
        if (!response.ok) throw new Error('Failed to fetch tasks');
        const data = await response.json();
        setTasks(data);
    } catch (error) {
        toast.error('No se pudieron cargar las tareas.');
    }
  };

  useEffect(() => {
    if (project) {
        fetchTasks();
    }
  }, [project]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskContent.trim()) return;
    try {
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newTaskContent, projectId: project.id, status: 'todo' }),
      });
      setNewTaskContent('');
      fetchTasks();
      toast.success('¡Task added!');
    } catch (error) {
      toast.error('Error adding the task.');
    }
  };

  function onDragStart(event: DragStartEvent) {
    if (event.active.data.current?.type === 'Task') {
      setActiveTask(event.active.data.current.task);
    }
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeContainer = active.data.current?.sortable.containerId as ColumnId;
    const overContainer = over.data.current?.sortable.containerId as ColumnId || over.id as ColumnId;
    
    if (activeContainer !== overContainer) {
      const activeId = Number(active.id);
      const newStatus = overContainer;
      const originalTasks = tasks;

      const updatedTasks = tasks.map(t => t.id === activeId ? { ...t, status: newStatus } : t);
      setTasks(updatedTasks);
      
      toast.promise(
          fetch('/api/tasks', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: activeId, status: newStatus }) })
              .then(res => { if (!res.ok) throw new Error('Failed to update task'); }),
          { loading: 'Moving the task...', success: '¡Task moved!', error: 'Error.' }
      ).catch(() => setTasks(originalTasks));
    }
  }

  const handleDeleteTask = async (id: number) => {
      if (window.confirm('Are you sure you want to delete this task?')) {
          toast.promise(
              fetch('/api/tasks', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
                  .then(res => { if (!res.ok) throw new Error('Failed to delete task'); }),
              { loading: 'Deleting...', success: 'Task deleted!', error: 'Error deleting task.' }
          ).then(() => fetchTasks());
      }
  };
  
  const columns = {
    todo: tasks.filter(t => t.status === 'todo'),
    inprogress: tasks.filter(t => t.status === 'inprogress'),
    done: tasks.filter(t => t.status === 'done'),
  };

  return (
    <div className="mt-8">
        <form onSubmit={handleAddTask} className="flex gap-4 mb-4">
            <input 
                type="text"
                value={newTaskContent}
                onChange={(e) => setNewTaskContent(e.target.value)}
                placeholder="Add new task..."
                className="flex-grow bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="submit" className="bg-gradient-to-r from-[#9BDCFE] to-[#99AFFC] text-white font-bold py-3 px-6 rounded-md ">Add</button>
        </form>
        <p className="text-center text-gray-500 mb-8 text-2xl">
            You can drag and drop tasks between columns to change their status.
        </p>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Column id="todo" title="To Do" tasks={columns.todo} onDeleteTask={handleDeleteTask} />
                <Column id="inprogress" title="In Progress" tasks={columns.inprogress} onDeleteTask={handleDeleteTask} />
                <Column id="done" title="Done" tasks={columns.done} onDeleteTask={handleDeleteTask} />
            </div>

            <DragOverlay>
                {activeTask ? <TaskCard task={activeTask} isOverlay onDelete={() => {}} /> : null}
            </DragOverlay>
        </DndContext>
    </div>
  );
}

// --- Componente Principal ---
export default function ProjectTracker() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchProjects = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/projects');
      if (!response.ok) throw new Error('Failed to fetch projects');
      const data = await response.json();
      setProjects(data);
      if (data.length > 0 && !selectedProject) {
        setSelectedProject(data[0]);
      }
    } catch (error) {
      toast.error('No se pudieron cargar los proyectos.');
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    fetchProjects();
  }, []);

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName }),
      });
      setNewProjectName('');
      fetchProjects();
      toast.success('¡Project Created!');
    } catch (error) {
      toast.error('Error creating the project.');
    }
  };

  const handleDeleteProject = async (id: number) => {
      if (window.confirm('Are you sure you want to delete this project and all its tasks?')) {
          toast.promise(
              fetch('/api/projects', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
                  .then(res => { if (!res.ok) throw new Error('Failed to delete project'); }),
              { loading: 'Deleting...', success: 'Project deleted!', error: 'Error deleting project.' }
          ).then(() => {
              setSelectedProject(null);
              fetchProjects();
          });
      }
  };

  return (
    <section className="py-20 px-4">
        <Toaster position="bottom-center" toastOptions={{ style: { background: '#1F2937', color: '#F9FAFB', border: '1px solid #374151' } }} />
      <div className="max-w-7xl mx-auto">
        
        
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 sm:p-8 mb-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <form onSubmit={handleAddProject} className="md:col-span-1 flex flex-col gap-4">
                <h3 className="text-2xl font-bold text-white">Create Project</h3>
                <input 
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="Name for the new project"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
                <button type="submit" className="bg-gradient-to-r from-[#9BDCFE] to-[#99AFFC] text-white font-bold py-3 px-4 rounded-md hover:opacity-90 transition">Create</button>
            </form>
            <div className="md:col-span-2">
                <h3 className="text-2xl font-bold text-white mb-4">Select Project</h3>
                <div className="flex flex-wrap gap-4">
                    {projects.map(project => (
                        <div key={project.id} className="flex items-center gap-0 bg-zinc-700 rounded-lg">
                            <button 
                                onClick={() => setSelectedProject(project)}
                                className={`py-2 pl-4 pr-3 transition ${selectedProject?.id === project.id ? 'bg-blue-600 text-white rounded-l-lg' : 'text-gray-300 hover:bg-zinc-600 rounded-l-lg'}`}
                            >
                                {project.name}
                            </button>
                            <button 
                                onClick={() => handleDeleteProject(project.id)}
                                className="py-2 pr-3 pl-2 text-gray-500 hover:text-red-500 transition rounded-r-lg hover:bg-zinc-600"
                            >
                                <TrashIcon />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
            {isLoading ? (
                <p className="text-center text-gray-400">Cargando proyectos...</p>
            ) : selectedProject ? (
                <motion.div
                    key={selectedProject.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                >
                    <h3 className="text-3xl font-bold text-white text-center mb-8">Board for: {selectedProject.name}</h3>
                    <KanbanBoard project={selectedProject} onTasksUpdate={fetchProjects} />
                </motion.div>
            ) : (
                <p className="text-center text-gray-400">Select a project or create a new one to start .</p>
            )}
        </AnimatePresence>
      </div>
    </section>
  );
}

