// Todo App JavaScript - Complete functionality with drag-and-drop, localStorage, and filtering

// DOM Elements
const addTaskForm = document.getElementById('addTaskForm');
const taskInput = document.getElementById('taskInput');
const dueDateInput = document.getElementById('dueDateInput');
const priorityInput = document.getElementById('priorityInput');
const tasksList = document.getElementById('tasksList');
const taskCount = document.getElementById('taskCount');
const emptyState = document.getElementById('emptyState');
const clearAllBtn = document.getElementById('clearAllBtn');
const priorityFilter = document.getElementById('priorityFilter');
const dateFilter = document.getElementById('dateFilter');

// App State
let tasks = [];
let draggedElement = null;
let draggedIndex = null;

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    renderTasks();
    setupEventListeners();
    setDefaultDate();
});

// Set default date to today
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    dueDateInput.value = today;
}

// Event Listeners Setup
function setupEventListeners() {
    // Form submission
    addTaskForm.addEventListener('submit', handleAddTask);
    
    // Clear all button
    clearAllBtn.addEventListener('click', handleClearAll);
    
    // Filter changes
    priorityFilter.addEventListener('change', renderTasks);
    dateFilter.addEventListener('change', renderTasks);
    
    // Drag and drop for tasks list
    tasksList.addEventListener('dragover', handleDragOver);
    tasksList.addEventListener('drop', handleDrop);
    tasksList.addEventListener('dragenter', handleDragEnter);
    tasksList.addEventListener('dragleave', handleDragLeave);
}

// Handle adding a new task
function handleAddTask(e) {
    e.preventDefault();
    
    const taskText = taskInput.value.trim();
    const dueDate = dueDateInput.value;
    const priority = priorityInput.value;
    
    if (!taskText) return;
    
    const newTask = {
        id: Date.now() + Math.random(),
        text: taskText,
        dueDate: dueDate,
        priority: priority,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.unshift(newTask); // Add to beginning
    saveTasks();
    renderTasks();
    
    // Reset form
    taskInput.value = '';
    taskInput.focus();
    
    // Show success animation
    showTaskAddedAnimation();
}

// Handle clearing all tasks
function handleClearAll() {
    if (tasks.length === 0) return;
    
    if (confirm('Are you sure you want to clear all tasks?')) {
        tasks = [];
        saveTasks();
        renderTasks();
        showClearAllAnimation();
    }
}

// Show animation when task is added
function showTaskAddedAnimation() {
    const addBtn = document.querySelector('.add-btn');
    addBtn.style.transform = 'scale(1.1)';
    setTimeout(() => {
        addBtn.style.transform = 'scale(1)';
    }, 200);
}

// Show animation when all tasks are cleared
function showClearAllAnimation() {
    const clearBtn = clearAllBtn;
    clearBtn.style.transform = 'scale(1.1)';
    setTimeout(() => {
        clearBtn.style.transform = 'scale(1)';
    }, 200);
}

// Toggle task completion
function toggleTaskCompletion(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
    }
}

// Delete a single task
function deleteTask(taskId) {
    const taskElement = document.querySelector(`[data-task-id="${taskId}"]`);
    if (taskElement) {
        taskElement.classList.add('removing');
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== taskId);
            saveTasks();
            renderTasks();
        }, 300);
    }
}

// Create task element
function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.draggable = true;
    li.dataset.taskId = task.id;
    
    if (task.completed) {
        li.classList.add('completed');
    }
    
    // Check if task is overdue
    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;
    
    li.innerHTML = `
        <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTaskCompletion(${task.id})"></div>
        <div class="task-content">
            <div class="task-text">${escapeHtml(task.text)}</div>
            <div class="task-meta">
                ${task.dueDate ? `
                    <div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                        📅 ${formatDate(task.dueDate)} ${isOverdue ? '(Overdue)' : ''}
                    </div>
                ` : ''}
                <div class="priority-badge ${task.priority}">${task.priority}</div>
            </div>
        </div>
        <div class="task-actions">
            <button class="action-btn complete" onclick="toggleTaskCompletion(${task.id})" title="Toggle completion">
                ${task.completed ? '↩️' : '✅'}
            </button>
            <button class="action-btn delete" onclick="deleteTask(${task.id})" title="Delete task">
                🗑️
            </button>
        </div>
    `;
    
    // Add drag and drop event listeners
    li.addEventListener('dragstart', (e) => handleDragStart(e, task.id));
    li.addEventListener('dragend', handleDragEnd);
    
    return li;
}

// Handle drag start
function handleDragStart(e, taskId) {
    draggedElement = e.target;
    draggedIndex = tasks.findIndex(t => t.id === taskId);
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

// Handle drag end
function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    draggedElement = null;
    draggedIndex = null;
}

// Handle drag over
function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

// Handle drag enter
function handleDragEnter(e) {
    e.preventDefault();
    if (e.target.classList.contains('task-item') && e.target !== draggedElement) {
        e.target.classList.add('drag-over');
    }
}

// Handle drag leave
function handleDragLeave(e) {
    if (e.target.classList.contains('task-item')) {
        e.target.classList.remove('drag-over');
    }
}

// Handle drop
function handleDrop(e) {
    e.preventDefault();
    
    if (!draggedElement) return;
    
    const targetElement = e.target.closest('.task-item');
    if (!targetElement || targetElement === draggedElement) return;
    
    targetElement.classList.remove('drag-over');
    
    const targetId = parseInt(targetElement.dataset.taskId);
    const targetIndex = tasks.findIndex(t => t.id === targetId);
    
    if (draggedIndex !== -1 && targetIndex !== -1) {
        // Reorder tasks array
        const [movedTask] = tasks.splice(draggedIndex, 1);
        tasks.splice(targetIndex, 0, movedTask);
        
        saveTasks();
        renderTasks();
    }
}

// Render tasks with filtering
function renderTasks() {
    const priorityFilterValue = priorityFilter.value;
    const dateFilterValue = dateFilter.value;
    
    // Filter tasks based on current filters
    let filteredTasks = tasks.filter(task => {
        // Priority filter
        if (priorityFilterValue !== 'all' && task.priority !== priorityFilterValue) {
            return false;
        }
        
        // Date filter
        if (dateFilterValue !== 'all' && task.dueDate) {
            const taskDate = new Date(task.dueDate);
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            switch (dateFilterValue) {
                case 'today':
                    return taskDate.toDateString() === today.toDateString();
                case 'tomorrow':
                    return taskDate.toDateString() === tomorrow.toDateString();
                case 'overdue':
                    return taskDate < today && !task.completed;
                default:
                    return true;
            }
        }
        
        return true;
    });
    
    // Clear current tasks
    tasksList.innerHTML = '';
    
    // Render filtered tasks
    filteredTasks.forEach(task => {
        const taskElement = createTaskElement(task);
        tasksList.appendChild(taskElement);
    });
    
    // Update task count
    updateTaskCount();
    
    // Show/hide empty state
    toggleEmptyState(filteredTasks.length === 0);
}

// Update task count display
function updateTaskCount() {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed).length;
    const remainingTasks = totalTasks - completedTasks;
    
    taskCount.textContent = `${remainingTasks} of ${totalTasks} tasks`;
}

// Toggle empty state visibility
function toggleEmptyState(isEmpty) {
    emptyState.style.display = isEmpty ? 'block' : 'none';
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('smartTodoTasks', JSON.stringify(tasks));
}

// Load tasks from localStorage
function loadTasks() {
    const savedTasks = localStorage.getItem('smartTodoTasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    }
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
        return 'Tomorrow';
    } else {
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add some sample tasks on first load if no tasks exist
if (localStorage.getItem('smartTodoTasks') === null) {
    const sampleTasks = [
        {
            id: Date.now() + 1,
            text: 'Welcome to Smart Todo! 🎉',
            dueDate: new Date().toISOString().split('T')[0],
            priority: 'high',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: Date.now() + 2,
            text: 'Try dragging tasks to reorder them',
            dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
            priority: 'medium',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: Date.now() + 3,
            text: 'Mark tasks as complete by clicking the checkbox',
            dueDate: new Date(Date.now() + 172800000).toISOString().split('T')[0], // Day after tomorrow
            priority: 'low',
            completed: false,
            createdAt: new Date().toISOString()
        }
    ];
    
    tasks = sampleTasks;
    saveTasks();
} 