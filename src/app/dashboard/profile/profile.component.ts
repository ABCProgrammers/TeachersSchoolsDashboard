import { Component, EventEmitter, Output } from '@angular/core';
import { AbstractControlOptions, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable, Subscription, catchError, forkJoin, of } from 'rxjs';
import { ModalMessageComponent } from '../../shared/components/modal-message/modal-message.component';
import { HttpService } from '../../core/services/http.service';
import { ConfirmPasswordValidator } from '../../shared/validators/confirm-password.validator';
import { SelectLocationComponent } from './components/select-location/select-location.component';
import { SubjectService } from '../../core/services/subject.service';
import { TokenStorageService } from '../../core/services/token-storage.service';
import { HeaderService } from '../../core/services/header.service';
@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent {
  formGroup: FormGroup;
  instituteTypes = [];
  cities = [];
  countries = [];
  districts = [];
  subscriptions = new Subscription();
  instituteInfo;
  logo;
  editorConfig = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      ['blockquote', 'code-block'],
      [{ 'header': 1 }, { 'header': 2 }],            
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'direction': 'rtl' }],
      [{ 'size': ['small', false, 'large', 'huge'] }], 
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': [] }],
      [{ 'align': [] }],
    ]
  }
  constructor(
    private fb: FormBuilder,
    public _httpService: HttpService,
    public _modalService: NgbModal,
    public _tokenStorageService: TokenStorageService,
    private _headerService: HeaderService,
    private _subjectService: SubjectService,
  ) { }
  ngOnInit() {
    this.getLookups();
    this.initForm();
    this._headerService.setTitle("Profile");
  }
  initForm() {
    this.formGroup = this.fb.group({
      instituteID: ['', [Validators.required]],
      instituteTypeID: [null, [Validators.required]],
      instituteNameEN: ['', [Validators.required]],
      instituteNameAR: ['', [Validators.required]],
      instituteCountryID: [null, [Validators.required]],
      instituteCityID: [null, [Validators.required]],
      instituteDistrictID: [null, [Validators.required]],
      location: [null],
      locationAddress: [null],
      instituteBrief: [null],
      contactPerson: [null],
      contactTel: ['', [Validators.required, Validators.minLength(9), Validators.maxLength(10)]],
      contactEmail: ['', [Validators.required, Validators.email]],
      contactMobile: ['', [Validators.required, Validators.minLength(9), Validators.maxLength(10)]],
      contactPassword: [''],
      status: [true],
    })
  }
  handleCancel() {
    this.f.markAsUntouched();
    this.f.markAsPristine();
  }
  getLookups() {
    this._httpService._spinnerService.show();
    const type = this._httpService.get(`20?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const country = this._httpService.get(`1?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const institute = this._httpService.get(this._httpService.apiUrl.Institutes.GetRegisteredInstitutes + `?instituteId=${this._tokenStorageService.getUser.instituteId}`).pipe(catchError(error => of(error)));
    forkJoin([type, country, institute]).subscribe((data) => {
      this.instituteTypes = data[0].data;
      this.countries = data[1].data;
      this.instituteInfo = data[2].data[0];
      this.getCities(this.instituteInfo?.instituteCountry?.lookupId)
      this.getDistricts(this.instituteInfo?.instituteCity?.lookupId)
      this._httpService._spinnerService.hide();
    });
  }
  getInstituteInfo() {
    this._httpService.get(this._httpService.apiUrl.Institutes.GetRegisteredInstitutes + `?instituteId=${this._tokenStorageService.getUser.instituteId}`).subscribe(response => {
      this.instituteInfo = response.data[0];
      let userInfo = this._tokenStorageService.getUser;
      userInfo = { ...userInfo, instituteLogo: this.instituteInfo?.instituteLogo }
      this._tokenStorageService.saveUser(userInfo);
      this._subjectService.isLogoUpdated.next(true);
    })
  }
  getCities(countryId) {
    this._httpService.get(`2?Take=1000&parentId=${countryId}`, 'baseUrl1').subscribe(response => {
      this.cities = response.data;
    })
  }
  getDistricts(cityId, from = '') {
    this._httpService.get(`3?Take=1000&parentId=${cityId}`, 'baseUrl1').subscribe(response => {
      this.districts = response.data;
      if (from !== 'change') {
        this.patchValueToForm();
      }
    })
  }
  handleCountryChange(event) {
    this.cities = [];
    this.districts = [];
    this.f.get('instituteCityID').setValue(null);
    this.f.get('instituteDistrictID').setValue(null);
    this.getCities(event?.id);
  }
  handleCityChange(event) {
    this.districts = [];
    this.f.get('instituteDistrictID').setValue(null);
    this.getDistricts(event?.id, 'change');
  }
  patchValueToForm() {
    this.f.patchValue(this.instituteInfo);
    let obj = {
      instituteID: this.instituteInfo.instituteID,
      instituteTypeID: this.instituteInfo.instituteType?.lookupId,
      instituteCountryID: this.instituteInfo.instituteCountry?.lookupId,
      instituteCityID: this.instituteInfo.instituteCity?.lookupId,
      instituteDistrictID: this.instituteInfo.instituteDistrict?.lookupId,
      location: this.instituteInfo?.instituteLocation,
      locationAddress: this.instituteInfo?.instituteAddress,
      status: this.instituteInfo.status?.lookupId == 14 && true || false,
    }
    this.f.patchValue(obj);
  }
  onFileChange(event) {
    let files = [...event.target.files];
    if (files.length > 0) {
      let isInvalid = this._httpService._helperService.checkInvalidImageFormat(files);
      if (!isInvalid) {
        files.forEach((file: File) => {
          this._httpService._helperService.fileToBase64(file).then(response => {
            this.logo = response;
          })
        })
      }
    }
  }
  selectLocation() {
    const modalRef = this._modalService.open(SelectLocationComponent, { size: 'lg' });
    modalRef.componentInstance.data = {};
  }
  handleSubmit() {
    if (this.f.invalid) {
      this.f.markAllAsTouched();
      return
    }
    this._httpService._spinnerService.show();
    let value = this.f.value;
    let formData = this._httpService._helperService.convertFormGroupToFormData(this.f, ['status', 'contactPassword']);
    formData.append('status', value.status ? '14' : '15');
    formData.append('instituteLogo', this.logo?.file || '');
    let url: Observable<any>;
    url = this._httpService.post(this._httpService.apiUrl.Institutes.EditInstitute, formData);//EDIT
    url.subscribe({
      next: response => {
        if (response.isSuccess) {
          this.responseModal('success', 'Profile has been updated successfully');
          if (this.logo?.file) {
            this.getInstituteInfo();
            this.logo = null;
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
  get f() {
    return this.formGroup;
  }
}
