import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { TodoService, Todo } from './todo.service';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-todo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './todo.component.html',
  styleUrl: './todo.css',
})
export class TodoComponent implements OnInit {
  todos: Todo[] = [];
  newTodoId: number | null = null;
  newTodo = '';
  selectedTodo: Todo | null = null;
  editDescription = '';
  editingTodoId: number | null = null;
  listEditDescription = '';
  statusMessage = '';
  isSaving = false;

  constructor(
    private todoService: TodoService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadTodos();
  }

  loadTodos(): void {
    this.todoService.getTodos().subscribe({
      next: (data) => {
        this.todos = this.sortTodos(data);

        if (this.selectedTodo) {
          const match = data.find(todo => todo.id === this.selectedTodo?.id) ?? null;
          this.selectedTodo = match;
          this.editDescription = match?.description ?? '';
        }

        this.refreshView();
      },
      error: () => {
        this.statusMessage = 'Could not load todos. Please make sure the API is running and try again.';
        this.refreshView();
      }
    });
  }

  addTodo(): void {
    const description = this.newTodo.trim();
    if (!description) return;
    if (this.newTodoId === null || !Number.isInteger(this.newTodoId)) {
      this.statusMessage = 'Please enter a valid integer ID.';
      this.refreshView();
      return;
    }
    if (this.todos.some(todo => todo.id === this.newTodoId)) {
      this.statusMessage = `Todo ID ${this.newTodoId} already exists. Please use a different ID.`;
      this.refreshView();
      return;
    }

    const todo: Todo = { id: this.newTodoId, description };

    this.isSaving = true;
    this.todoService
      .addTodo(todo)
      .pipe(finalize(() => (this.isSaving = false)))
      .subscribe({
        next: (createdTodo) => {
          this.newTodoId = null;
          this.newTodo = '';
          this.todos = this.sortTodos([...this.todos, createdTodo]);
          this.selectedTodo = createdTodo;
          this.editDescription = createdTodo.description;
          this.statusMessage = 'Todo created.';
          this.refreshView();
        },
        error: () => {
          this.statusMessage = 'Could not create the todo. Make sure the ID is unique and an integer.';
          this.refreshView();
        }
      });
  }

  viewTodo(id: number): void {
    this.todoService.getTodo(id).subscribe({
      next: (todo) => {
        this.selectedTodo = todo;
        this.editDescription = todo.description;
        this.cancelListEdit();
        this.statusMessage = `Viewing todo #${todo.id}.`;
        this.refreshView();
      },
      error: () => {
        this.statusMessage = `Could not load todo #${id}.`;
        this.refreshView();
      }
    });
  }

  updateSelectedTodo(): void {
    if (!this.selectedTodo) return;

    const description = this.editDescription.trim();
    if (!description) return;

    const updatedTodo: Todo = {
      ...this.selectedTodo,
      description,
    };

    this.isSaving = true;
    this.todoService
      .updateTodo(updatedTodo)
      .pipe(finalize(() => (this.isSaving = false)))
      .subscribe({
        next: () => {
          this.selectedTodo = updatedTodo;
          this.todos = this.sortTodos(
            this.todos.map(todo => (todo.id === updatedTodo.id ? updatedTodo : todo))
          );
          if (this.editingTodoId === updatedTodo.id) {
            this.listEditDescription = updatedTodo.description;
          }
          this.statusMessage = `Todo #${updatedTodo.id} updated.`;
          this.refreshView();
          this.loadTodos();
        },
        error: () => {
          this.statusMessage = `Could not update todo #${updatedTodo.id}.`;
          this.refreshView();
      }
    });
  }

  startListEdit(todo: Todo): void {
    this.editingTodoId = todo.id;
    this.listEditDescription = todo.description;
    this.statusMessage = `Editing todo #${todo.id}.`;
    this.refreshView();
  }

  saveListEdit(todo: Todo): void {
    const description = this.listEditDescription.trim();
    if (!description) {
      this.statusMessage = 'Description cannot be empty.';
      this.refreshView();
      return;
    }

    const updatedTodo: Todo = {
      ...todo,
      description,
    };

    this.isSaving = true;
    this.todoService
      .updateTodo(updatedTodo)
      .pipe(finalize(() => (this.isSaving = false)))
      .subscribe({
        next: () => {
          this.todos = this.sortTodos(
            this.todos.map(item => (item.id === updatedTodo.id ? updatedTodo : item))
          );
          if (this.selectedTodo?.id === updatedTodo.id) {
            this.selectedTodo = updatedTodo;
            this.editDescription = updatedTodo.description;
          }
          this.cancelListEdit();
          this.statusMessage = `Todo #${updatedTodo.id} updated from the list.`;
          this.refreshView();
        },
        error: () => {
          this.statusMessage = `Could not update todo #${updatedTodo.id}.`;
          this.refreshView();
        }
      });
  }

  cancelListEdit(): void {
    this.editingTodoId = null;
    this.listEditDescription = '';
    this.refreshView();
  }

  deleteTodo(id: number): void {
    this.todoService.deleteTodo(id).subscribe({
      next: () => {
        this.todos = this.todos.filter(todo => todo.id !== id);
        if (this.editingTodoId === id) {
          this.cancelListEdit();
        }
        if (this.selectedTodo?.id === id) {
          this.clearSelection();
        }
        this.statusMessage = `Todo #${id} deleted.`;
        this.refreshView();
      },
      error: () => {
        this.statusMessage = `Could not delete todo #${id}.`;
        this.refreshView();
      }
    });
  }

  clearSelection(): void {
    this.selectedTodo = null;
    this.editDescription = '';
    this.refreshView();
  }

  private refreshView(): void {
    this.cdr.detectChanges();
  }

  private sortTodos(todos: Todo[]): Todo[] {
    return [...todos].sort((a, b) => a.id - b.id);
  }
}
