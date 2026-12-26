import { Component, EventEmitter, Output } from '@angular/core';
import { AbstractControlOptions, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { ModalMessageComponent } from '../../shared/components/modal-message/modal-message.component';
import { HttpService } from '../../core/services/http.service';
import { TokenStorageService } from '../../core/services/token-storage.service';
import { jwtDecode } from 'jwt-decode';
import { SubjectService } from '../../core/services/subject.service';
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  formGroup: FormGroup;
  showPassword = false;
  rememberMe = false;
  constructor(
    private fb: FormBuilder,
    public _httpService: HttpService,
    public _tokenStorageService: TokenStorageService,
    public _modalService: NgbModal,
  ) {
    this.isUserLoggedIn();
  }
  ngOnInit() {
    this.initForm();
    let values = JSON.parse(localStorage.getItem('rememberme'))
    this.f.patchValue(values);
  }
  initForm() {
    this.formGroup = this.fb.group({
      email: ['', [Validators.required]],
      password: ['', [Validators.required]],
    })
  }
  handleRemembermeChange(event) {
    let checked = event.target.checked;
    if (checked) {
      localStorage.setItem('rememberme', JSON.stringify(this.f.value));
    }
    else {
      localStorage.removeItem('rememberme');
    }
  }
  handleSubmit() {
    if (this.f.invalid) {
      this.f.markAllAsTouched();
      return
    }
    this._httpService._spinnerService.show();
    let url: Observable<any>;
    url = this._httpService.post(this._httpService.apiUrl.Institutes.LoginInstitute, this.f.value);//EDIT
    url.subscribe({
      next: response => {
        if (response.isSuccess) {
          this._tokenStorageService.saveToken(response.data?.token?.token);
          let userInfo = {
            instituteId: response.data?.instituteID,
            instituteName: response.data?.instituteNameEN,
            email: response.data?.contactEmail,
            mobile: response.data?.contactMobile,
            instituteLogo: response.data?.instituteLogo,
            instituteCountry: response.data?.instituteCountry?.lookupId,
          }
          this._tokenStorageService.saveUser(userInfo);
          this._httpService._helperService.navigateToRoute('/profile');
          if (!this.rememberMe) {
            localStorage.removeItem('rememberme');
          }
        }
        else
          this.responseModal('error', response.error.messageEn);
      },
      error: err => {
        this.responseModal('error', err.messageEn);
      }
    }).add(() => { this._httpService._spinnerService.hide() })
  }
  responseModal(type, message) {
    const ref = this._modalService.open(ModalMessageComponent);
    ref.componentInstance.type = type;
    ref.componentInstance.message = message;
  }
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
  get f() {
    return this.formGroup;
  }
  isUserLoggedIn() {
    const currentUserToken = this._tokenStorageService.getToken;
    if (currentUserToken) {
      if (this.isTokenValid(currentUserToken)) {
        this._httpService._helperService.navigateToRoute('/profile')
      }
    }
  }
  private isTokenValid(token: string): boolean {
    try {
      const decodedToken: any = jwtDecode(token);
      const currentTime = Math.floor(Date.now() / 1000); // Current time in seconds
      return decodedToken.exp > currentTime; // Check if token is not expired
    } catch (error) {
      console.error('Error decoding token:', error);
      return false; // Return false if token is not valid
    }
  }
}
