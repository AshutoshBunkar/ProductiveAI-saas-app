"use client";

import { useState } from "react";
import { Plus, Trash2, Edit2, Check, X } from "lucide-react";
import { createSettingsCategory, updateSettingsCategory, deleteSettingsCategory } from "../actions";

export default function CategorySettings({ categories, setCategories }: { categories: any[], setCategories: any }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({ name: "", moduleType: "task", color: "#94a3b8" });

  const handleAdd = async () => {
    if (!formData.name) return;
    const slug = formData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const newCat = await createSettingsCategory({ ...formData, slug });
    setCategories([...categories, newCat]);
    setIsAdding(false);
    setFormData({ name: "", moduleType: "task", color: "#94a3b8" });
  };

  const handleUpdate = async (id: number) => {
    if (!formData.name) return;
    const slug = formData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const updatedCat = await updateSettingsCategory(id, { name: formData.name, slug, color: formData.color });
    setCategories(categories.map(c => c.id === id ? updatedCat : c));
    setEditingId(null);
  };

  const handleDelete = async (id: number) => {
    await deleteSettingsCategory(id);
    setCategories(categories.filter(c => c.id !== id));
  };

  const startEdit = (cat: any) => {
    setEditingId(cat.id);
    setFormData({ name: cat.name, moduleType: cat.moduleType, color: cat.color });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Categories</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Manage categories across different modules.</p>
        </div>
        <button 
          onClick={() => {
            setIsAdding(true);
            setEditingId(null);
            setFormData({ name: "", moduleType: "task", color: "#94a3b8" });
          }}
          className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md text-sm font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800">
        
        {isAdding && (
          <div className="p-4 flex items-center gap-4 bg-zinc-50 dark:bg-zinc-950/50">
            <input 
              type="color" 
              value={formData.color} 
              onChange={e => setFormData({ ...formData, color: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border-0 p-0 bg-transparent"
            />
            <input 
              type="text" 
              placeholder="Category Name" 
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md text-sm outline-none focus:border-indigo-500"
              autoFocus
            />
            <select
              value={formData.moduleType}
              onChange={e => setFormData({ ...formData, moduleType: e.target.value })}
              className="px-3 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md text-sm outline-none focus:border-indigo-500"
            >
              <option value="task">Tasks / Kanban</option>
              <option value="calendar">Calendar</option>
              <option value="note">Notes</option>
              <option value="reminder">Reminders</option>
            </select>
            <div className="flex items-center gap-2">
              <button onClick={handleAdd} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-md transition-colors"><Check className="w-4 h-4" /></button>
              <button onClick={() => setIsAdding(false)} className="p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"><X className="w-4 h-4" /></button>
            </div>
          </div>
        )}

        {categories.length === 0 && !isAdding && (
          <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No categories yet. Click "Add Category" to create one.
          </div>
        )}

        {categories.map((cat) => (
          <div key={cat.id} className="p-4 flex items-center gap-4 group hover:bg-zinc-50 dark:hover:bg-zinc-900/80 transition-colors">
            {editingId === cat.id ? (
              <>
                <input 
                  type="color" 
                  value={formData.color} 
                  onChange={e => setFormData({ ...formData, color: e.target.value })}
                  className="w-8 h-8 rounded cursor-pointer border-0 p-0 bg-transparent"
                />
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md text-sm outline-none focus:border-indigo-500"
                  autoFocus
                />
                <span className="text-xs px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded-md uppercase tracking-wider font-medium">{cat.moduleType}</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleUpdate(cat.id)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-md transition-colors"><Check className="w-4 h-4" /></button>
                  <button onClick={() => setEditingId(null)} className="p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"><X className="w-4 h-4" /></button>
                </div>
              </>
            ) : (
              <>
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }}></div>
                <span className="flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">{cat.name}</span>
                <span className="text-xs px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded-md uppercase tracking-wider font-medium">{cat.moduleType}</span>
                <div className="opacity-0 group-hover:opacity-100 flex items-center gap-2 transition-opacity">
                  <button onClick={() => startEdit(cat)} className="p-1.5 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-md transition-colors"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(cat.id)} className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
