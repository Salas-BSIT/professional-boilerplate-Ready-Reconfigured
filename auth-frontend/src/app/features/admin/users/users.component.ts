import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

interface ManagedUser { id: number; name: string; email: string; age: number | null; gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say' | null; isActive: boolean; isVerified: boolean; role: 'user' | 'admin'; createdAt: string; }
interface UserListResponse { success: boolean; data: ManagedUser[]; meta: { total: number; page: number; limit: number; totalPages: number; }; }
interface ApiResponse<T> { success: boolean; data: T; message?: string; }

@Component({
  selector: 'app-admin-users', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './users.component.html', styleUrl: './users.component.css'
})
export class UsersComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private changeDetector = inject(ChangeDetectorRef);
  private apiUrl = `${environment.apiUrl}/users`;
  currentUser = this.auth.currentUser;
  users: ManagedUser[] = [];
  loading = false; saving = false; error = ''; notice = ''; search = '';
  showForm = false; editingId: number | null = null;
  form = this.emptyForm();

  ngOnInit(): void { this.loadUsers(); }
  private emptyForm() { return { name: '', email: '', password: '', age: null as number | null, gender: '' as '' | 'Male' | 'Female' | 'Other' | 'Prefer not to say', role: 'user' as 'user' | 'admin' }; }
  get filteredUsers(): ManagedUser[] {
    const q = this.search.trim().toLowerCase();
    return this.users.filter(u => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }
  get activeCount(): number { return this.users.filter(u => u.isActive).length; }
  get adminCount(): number { return this.users.filter(u => u.role === 'admin').length; }
  loadUsers(): void {
    this.loading = true;
    this.error = '';

    this.http.get<UserListResponse>(`${this.apiUrl}?page=1&limit=100&sort=createdAt&order=DESC`).subscribe({
      next: response => {
        // The API returns the user array directly in response.data and the
        // pagination information in response.meta.
        this.users = Array.isArray(response?.data)
          ? response.data.map(user => ({
              ...user,
              isActive: Boolean(user.isActive),
              role: user.role === 'admin' ? 'admin' : 'user'
            }))
          : [];
        this.loading = false;
        // Angular 21 uses zoneless change detection by default. Explicitly
        // schedule a view update after this HttpClient subscription completes.
        this.changeDetector.markForCheck();
      },
      error: error => {
        console.error('Failed to load admin users:', error);
        this.error = error.error?.error?.message || 'Unable to load users. Check administrator access.';
        if (error.status === 400 && error.error?.error?.code === 'DATABASE_ERROR') {
          this.error = 'The users database schema is out of date. Run the production database migrations on Render, then refresh this page.';
        }
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    });
  }
  openCreate(): void { this.editingId = null; this.form = this.emptyForm(); this.showForm = true; this.error = ''; this.notice = ''; }
  editUser(user: ManagedUser): void { this.editingId = user.id; this.form = { name: user.name, email: user.email, password: '', age: user.age, gender: user.gender || '', role: user.role }; this.showForm = true; this.error = ''; this.notice = ''; }
  closeForm(): void { this.showForm = false; this.editingId = null; this.form = this.emptyForm(); }
  saveUser(): void {
    if (!this.form.name.trim() || !this.form.email.trim() || (!this.editingId && !this.form.password)) { this.error = 'Please complete the required fields.'; return; }
    this.saving = true; this.error = '';
    const payload: any = { name: this.form.name.trim(), email: this.form.email.trim(), age: this.form.age, gender: this.form.gender || null, role: this.form.role };
    if (this.form.password) payload.password = this.form.password;
    const request = this.editingId ? this.http.put<ApiResponse<ManagedUser>>(`${this.apiUrl}/${this.editingId}`, payload) : this.http.post<ApiResponse<ManagedUser>>(this.apiUrl, payload);
    request.subscribe({
      next: r => {
        if (this.editingId) this.users = this.users.map(u => u.id === r.data.id ? r.data : u);
        else this.users = [r.data, ...this.users];
        this.notice = this.editingId ? 'User updated successfully.' : 'User created successfully.';
        this.closeForm(); this.saving = false;
        this.changeDetector.markForCheck();
      },
      error: e => { this.error = e.error?.error?.message || 'Unable to save user.'; this.saving = false; this.changeDetector.markForCheck(); }
    });
  }
  toggleStatus(user: ManagedUser): void {
    this.http.put<ApiResponse<ManagedUser>>(`${this.apiUrl}/${user.id}`, { isActive: !user.isActive }).subscribe({
      next: r => { this.users = this.users.map(u => u.id === user.id ? r.data : u); this.notice = `Account ${r.data.isActive ? 'activated' : 'deactivated'}.`; this.changeDetector.markForCheck(); },
      error: e => { this.error = e.error?.error?.message || 'Unable to update account status.'; this.changeDetector.markForCheck(); }
    });
  }
  verifyUser(user: ManagedUser): void {
    this.http.put<ApiResponse<ManagedUser>>(`${this.apiUrl}/${user.id}`, { isVerified: true }).subscribe({
      next: r => { this.users = this.users.map(u => u.id === user.id ? r.data : u); this.notice = `${user.name} has been verified.`; this.changeDetector.markForCheck(); },
      error: e => { this.error = e.error?.error?.message || 'Unable to verify user.'; this.changeDetector.markForCheck(); }
    });
  }
  deleteUser(user: ManagedUser): void {
    if (user.id === this.currentUser()?.id) { this.error = 'You cannot delete your own administrator account.'; return; }
    if (!window.confirm(`Delete ${user.name}? This action cannot be undone.`)) return;
    this.http.delete(`${this.apiUrl}/${user.id}`).subscribe({
      next: () => { this.users = this.users.filter(u => u.id !== user.id); this.notice = 'User deleted successfully.'; this.changeDetector.markForCheck(); },
      error: e => { this.error = e.error?.error?.message || 'Unable to delete user.'; this.changeDetector.markForCheck(); }
    });
  }
  backToDashboard(): void { this.router.navigate(['/dashboard']); }
  backToTasks(): void { this.router.navigate(['/dashboard'], { queryParams: { view: 'tasks' } }); }
  logout(): void { this.auth.logout(); }
}
