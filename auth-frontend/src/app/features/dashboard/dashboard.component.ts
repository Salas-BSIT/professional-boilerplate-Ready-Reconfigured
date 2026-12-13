import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../environments/environment';

type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
type TaskPriority = 'Low' | 'Medium' | 'High';
interface Task { id: number; userId: number; title: string; description: string | null; priority: TaskPriority; status: TaskStatus; dueDate: string | null; createdAt: string; }
interface ApiResponse<T> { success: boolean; data: T; message?: string; }

@Component({
  selector: 'app-dashboard', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html', styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private changeDetector = inject(ChangeDetectorRef);
  private apiUrl = environment.apiUrl + '/tasks';
  currentUser = this.auth.currentUser;
  activeView: 'dashboard' | 'tasks' = 'dashboard';
  showTaskForm = false;
  tasks: Task[] = [];
  loading = false; saving = false; error = ''; notice = ''; search = '';
  summarizing = false; summaryError = ''; aiSummary = ''; summaryTaskCount = 0;
  filter: 'All' | TaskStatus = 'All';
  editingId: number | null = null;
  form = this.emptyForm();
  showProfileEditor = false;
  profileSaving = false; profileError = ''; profileNotice = '';
  passwordSaving = false; passwordError = ''; passwordNotice = '';
  passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
  profileForm = { name: '', age: null as number | null, gender: '' as '' | 'Male' | 'Female' | 'Other' | 'Prefer not to say' };

  ngOnInit(): void {
    // Restore the Tasks view when returning from Admin > Users. The dashboard
    // component is recreated on route navigation, so its in-memory view state
    // must be restored from the URL. Tasks are then fetched again from the API.
    this.route.queryParamMap.subscribe(params => {
      if (params.get('view') === 'tasks') {
        this.activeView = 'tasks';
      }
      this.changeDetector.markForCheck();
    });
    this.auth.getCurrentUser().subscribe({
      next: user => { this.profileForm = { name: user.name, age: user.age ?? null, gender: user.gender ?? '' }; this.changeDetector.markForCheck(); this.loadTasks(); },
      error: () => this.loadTasks()
    });
  }
  toggleProfileEditor(): void { this.showProfileEditor = !this.showProfileEditor; this.profileError = ''; this.profileNotice = ''; }
  saveProfile(): void {
    this.profileSaving = true; this.profileError = ''; this.profileNotice = '';
    this.http.put<ApiResponse<any>>(environment.apiUrl + '/users/me', {
      name: this.profileForm.name.trim(), age: this.profileForm.age, gender: this.profileForm.gender || null
    }).subscribe({
      next: response => {
        const updatedUser = response.data;
        if (updatedUser) {
          // Keep the existing id, email, role and authentication state intact.
          this.auth.updateCurrentUser({ ...this.currentUser()!, ...updatedUser });
        }
        this.profileSaving = false;
        this.profileNotice = 'Overview updated successfully.';
        this.changeDetector.markForCheck();
      },
      error: e => { this.profileError = e.error?.error?.message || 'Unable to update profile.'; this.profileSaving = false; this.changeDetector.markForCheck(); }
    });
  }
  changePassword(): void {
    this.passwordError = ''; this.passwordNotice = '';
    if (this.passwordForm.newPassword.length < 8 || !/[A-Za-z]/.test(this.passwordForm.newPassword) || !/\d/.test(this.passwordForm.newPassword)) {
      this.passwordError = 'New password must be at least 8 characters and contain a letter and a number.'; return;
    }
    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) { this.passwordError = 'New passwords do not match.'; return; }
    this.passwordSaving = true;
    this.http.put<ApiResponse<null>>(environment.apiUrl + '/users/me/password', { currentPassword: this.passwordForm.currentPassword, newPassword: this.passwordForm.newPassword }).subscribe({
      next: () => { this.passwordSaving = false; this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' }; this.passwordNotice = 'Password changed successfully.'; this.changeDetector.markForCheck(); },
      error: e => { this.passwordSaving = false; this.passwordError = e.error?.error?.message || 'Unable to change password.'; this.changeDetector.markForCheck(); }
    });
  }
  private emptyForm() { return { title: '', description: '', priority: 'Medium' as TaskPriority, status: 'Pending' as TaskStatus, dueDate: '' }; }
  showOverview(): void { this.activeView = 'dashboard'; this.showTaskForm = false; }
  showTasks(): void { this.activeView = 'tasks'; this.loadTasks(); }
  openNewTask(): void { this.activeView = 'tasks'; this.editingId = null; this.form = this.emptyForm(); this.showTaskForm = true; this.error = ''; this.notice = ''; }
  closeTaskForm(): void { this.showTaskForm = false; this.editingId = null; this.form = this.emptyForm(); }

  summarizeTasks(): void {
    this.summarizing = true; this.summaryError = ''; this.aiSummary = '';
    this.http.post<ApiResponse<{ summary: string; taskCount: number; model: string }>>(`${this.apiUrl}/summary`, {
      status: this.filter, search: this.search.trim()
    }).subscribe({
      next: r => { this.aiSummary = r.data.summary; this.summaryTaskCount = r.data.taskCount; this.summarizing = false; this.changeDetector.markForCheck(); },
      error: e => { this.summaryError = e.error?.error?.message || 'Unable to generate an AI summary. Please try again.'; this.summarizing = false; this.changeDetector.markForCheck(); }
    });
  }
  dismissSummary(): void { this.aiSummary = ''; this.summaryError = ''; }

  loadTasks(): void {
    this.loading = true; this.error = '';
    this.http.get<ApiResponse<Task[]>>(this.apiUrl).subscribe({
      next: r => { this.tasks = Array.isArray(r.data) ? r.data : []; this.loading = false; this.changeDetector.markForCheck(); },
      error: e => { this.error = e.error?.error?.message || 'Unable to load tasks. Please try again.'; this.loading = false; this.changeDetector.markForCheck(); }
    });
  }
  get visibleTasks(): Task[] {
    const q = this.search.trim().toLowerCase();
    return this.tasks.filter(t => (this.filter === 'All' || t.status === this.filter) && (!q || t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q)));
  }
  count(status: TaskStatus): number { return this.tasks.filter(t => t.status === status).length; }

  submitTask(): void {
    if (!this.form.title.trim()) { this.error = 'Please enter a task title.'; return; }
    this.saving = true; this.error = ''; this.notice = '';
    const payload = { ...this.form, title: this.form.title.trim(), dueDate: this.form.dueDate || null };
    const request = this.editingId ? this.http.put<ApiResponse<Task>>(`${this.apiUrl}/${this.editingId}`, payload) : this.http.post<ApiResponse<Task>>(this.apiUrl, payload);
    request.subscribe({
      next: r => {
        if (this.editingId) this.tasks = this.tasks.map(t => t.id === r.data.id ? r.data : t);
        else this.tasks = [r.data, ...this.tasks];
        this.notice = this.editingId ? 'Task updated successfully.' : 'Task created successfully.';
        this.showTaskForm = false; this.editingId = null; this.form = this.emptyForm(); this.saving = false; this.changeDetector.markForCheck();
      },
      error: e => { this.error = e.error?.error?.message || 'Unable to save task.'; this.saving = false; this.changeDetector.markForCheck(); }
    });
  }
  editTask(task: Task): void {
    this.editingId = task.id; this.form = { title: task.title, description: task.description || '', priority: task.priority, status: task.status, dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '' };
    this.showTaskForm = true; this.activeView = 'tasks'; this.notice = ''; this.error = ''; window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  updateStatus(task: Task, status: TaskStatus): void {
    this.http.put<ApiResponse<Task>>(`${this.apiUrl}/${task.id}`, { status }).subscribe({
      next: r => { this.tasks = this.tasks.map(t => t.id === task.id ? r.data : t); this.notice = 'Task status updated.'; this.changeDetector.markForCheck(); },
      error: e => { this.error = e.error?.error?.message || 'Unable to update task status.'; this.changeDetector.markForCheck(); }
    });
  }
  deleteTask(task: Task): void {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    this.http.delete(`${this.apiUrl}/${task.id}`).subscribe({
      next: () => { this.tasks = this.tasks.filter(t => t.id !== task.id); this.notice = 'Task deleted.'; this.changeDetector.markForCheck(); },
      error: e => { this.error = e.error?.error?.message || 'Unable to delete task.'; this.changeDetector.markForCheck(); }
    });
  }
  openAdminUsers(): void {
    this.router.navigate(['/admin/users'], { queryParams: { returnView: this.activeView === 'tasks' ? 'tasks' : 'overview' } });
  }
  logout(): void { this.auth.logout(); }
}
