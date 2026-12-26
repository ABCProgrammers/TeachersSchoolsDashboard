import { Component, EventEmitter, Output } from '@angular/core';
import { AbstractControlOptions, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { ModalMessageComponent } from '../../shared/components/modal-message/modal-message.component';
import { HttpService } from '../../core/services/http.service';
import { ConfirmPasswordValidator } from '../../shared/validators/confirm-password.validator';
import { jwtDecode } from 'jwt-decode';
import { TokenStorageService } from '../../core/services/token-storage.service';
@Component({
  selector: 'app-registeration',
  templateUrl: './registeration.component.html',
  styleUrls: ['./registeration.component.scss']
})
export class RegisterationComponent {
  formGroup: FormGroup;
  instituteTypes = [];
  cities = [];
  countries = [];
  showPassword = false;
  showConfirmPassword = false;
  countryDialCode = '962'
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
    this.getLookups();
  }
  getLookups() {
    const type = this._httpService.get(`20?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const country = this._httpService.get(`1?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const city = this._httpService.get(`2?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    forkJoin([type, country, city]).subscribe((data) => {
      this.instituteTypes = data[0].data;
      this.countries = data[1].data;
      this.cities = data[2].data;
    });
  }
  initForm() {
    this.formGroup = this.fb.group({
      instituteTypeID: [null, [Validators.required]],
      instituteNameEN: ['', [Validators.required]],
      instituteCountryID: [null, [Validators.required]],
      instituteCityID: [null, [Validators.required]],
      contactEmail: ['', [Validators.required, Validators.email]],
      contactMobile: ['', [Validators.required, Validators.minLength(9), Validators.maxLength(10)]],
      contactPassword: ['', [Validators.required]],
      confirmPassword: ['', [Validators.required]],
    }, { validators: ConfirmPasswordValidator })
  }
  handleMobileInputCountryChange(e) {
    this.countryDialCode = e.dialCode;
  }
  togglePasswordVisibility(from): void {
    if (from == 'pass')
      this.showPassword = !this.showPassword;
    else
      this.showConfirmPassword = !this.showConfirmPassword;
  }
  handleSubmit() {
    if (this.f.invalid) {
      this.f.markAllAsTouched();
      return
    }
    let value = this.f.value;
    this._httpService._spinnerService.show();
    let formData = this._httpService._helperService.convertFormGroupToFormData(this.f, ['contactMobile']);
    formData.append('contactMobile', (this.countryDialCode + value.contactMobile))
    let url: Observable<any>;
    url = this._httpService.post(this._httpService.apiUrl.Institutes.RegisterInstitute, formData);//EDIT
    url.subscribe({
      next: response => {
        if (response.isSuccess) {
          this.responseModal('success', 'Institute has been registered successfully');
          this._httpService._helperService.navigateToRoute('/login');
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
