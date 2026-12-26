import { Component } from '@angular/core';
import { HttpService } from '../../core/services/http.service';
import { HeaderService } from '../../core/services/header.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TableColumn, TableConfig } from '../../shared/components/table-advanced/table-advanced-interfaces';
import { catchError, debounceTime, distinctUntilChanged, forkJoin, of } from 'rxjs';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ModalMessageComponent } from '../../shared/components/modal-message/modal-message.component';
import { ShowAttachmentsComponent } from '../../shared/components/show-attachments/show-attachments.component';
import { ApplicationStatusComponent } from './components/application-status/application-status.component';
import { ApplicationReplyComponent } from './components/application-reply/application-reply.component';
import { DatePipe } from '@angular/common';
import { TokenStorageService } from '../../core/services/token-storage.service';

@Component({
  selector: 'app-applications',
  templateUrl: './applications.component.html',
  styleUrls: ['./applications.component.scss']
})
export class ApplicationsComponent {
  pageNo = 1;
  total = 0;
  limit = 6;
  tableConfig: TableConfig = {
    paging: true,
    filter: {
      Sort: 1,
      PageSize: this.limit,
    },
    hideTotalRecord: true,
  };
  tableColumns: TableColumn[] = [];
  jobList = [];
  applicationList = [];
  filterParams;
  filterForm: FormGroup;
  status = [];
  isFilter = false;
  constructor(
    private fb: FormBuilder,
    private _modalService: NgbModal,
    private _headerService: HeaderService,
    private _httpService: HttpService,
    private _datePipe: DatePipe,
    private _tokenService: TokenStorageService

  ) {
    this._headerService.setTitle("Applications");
  }
  ngOnInit() {
    this.initFilterForm();
    this.initTableColumns();
    this.getList();
    this.getLookups();
  }
  initFilterForm() {
    this.filterForm = this.fb.group({
      jobId: [null],
      appliedDate: [''],
      repliedDate: [''],
      teacherName: [''],
      mobile: [''],
      email: [''],
      seen: [false],
      status: [null],
    });
    this.filterForm.valueChanges
      .pipe(debounceTime(500), distinctUntilChanged())
      .subscribe((data) => {
        this.pageNo = 1;
        this.tableConfig = {
          ...this.tableConfig,
          ...{ filter: { ...this.tableConfig.filter, Sort: 1 } },
        };
        let formValues = this._httpService._helperService.trim({ ...data });
        if (formValues.appliedDate) {

          formValues = {
            ...formValues,
            appliedOnFrom: this._datePipe.transform(formValues.appliedDate[0], 'yyyy-MM-dd'),
            appliedOnTo: this._datePipe.transform(formValues.appliedDate[1], 'yyyy-MM-dd')
          };
          delete formValues.appliedDate;
        }
        if (formValues.repliedDate) {
          formValues = {
            ...formValues,
            repliedOnFrom: this._datePipe.transform(formValues.repliedDate[0], 'yyyy-MM-dd'),
            repliedOnTo: this._datePipe.transform(formValues.repliedDate[1], 'yyyy-MM-dd'),
          };
          delete formValues.repliedDate;
        }
        this.filterParams = new URLSearchParams(formValues).toString();
        this.getList(this.filterParams);
      });
  }
  toggleFilter() {
    this.isFilter = !this.isFilter;
  }
  clearInputValue(control) {
    this.filterForm.get(control).setValue('');
  }
  getLookups() {
    this._httpService._spinnerService.show();
    const status = this._httpService.get(`4?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const jobs = this._httpService.get(this._httpService.apiUrl.Jobs.GetJobs + `?createdById=${this._tokenService.getUser.instituteId}&pageSize=1000`).pipe(catchError(error => of(error)));
    forkJoin([status, jobs]).subscribe((data) => {
      this.status = data[0].data;
      this.jobList = data[1].data;
      this._httpService._spinnerService.hide();
    });
  }
  resetFilterForm() {
    this.pageNo = 1;
    this.filterForm.reset();
    this.filterParams = "";
  }
  handleReply(row) {
    const modalRef = this._modalService.open(ApplicationReplyComponent);
    modalRef.componentInstance.data = { row };
    modalRef.componentInstance.eventData.subscribe(response => {
      if (response)
        this.getList();
    })
  }
  handleChangeStatus(row) {
    const modalRef = this._modalService.open(ApplicationStatusComponent, { scrollable: false });
    modalRef.componentInstance.data = { row };
    modalRef.componentInstance.eventData.subscribe(response => {
      if (response)
        this.getList();
    })
  }
  viewAttachment(row) {
    const modalRef = this._modalService.open(ShowAttachmentsComponent);
    modalRef.componentInstance.data = { attachments: [row?.applicantCV] };
  }
  handleDelete(row) {
    const modelRef = this._modalService.open(ConfirmModalComponent);
    modelRef.componentInstance.data = {
      headingText: "Delete",
      confirmText: " Delete",
      body: "Are you sure you want to delete this job?",
    };
    modelRef.componentInstance.eventData.subscribe((x) => {
      if (x) {
        let formData = new FormData();
        formData.append("userId", row.lookupTypeID);
        this._httpService._spinnerService.show();
        this._httpService.post(this._httpService.apiUrl.Jobs.DeleteJob, formData).subscribe({
          next: (response) => {
            if (response.isSuccess) {
              this.responseModal('success', 'Job deleted successfully!')
              //this.resetFilterForm();
              this.getList();
            }
          },
        }).add(() => { this._httpService._spinnerService.hide() });
      }
    });
  }
  responseModal(type, message) {
    const ref = this._modalService.open(ModalMessageComponent);
    ref.componentInstance.type = type;
    ref.componentInstance.message = message;
  }
  getList(params?) {
    let APIURL = `${this._httpService.apiUrl.Jobs.ViewSbmittedApplications}?`;
    let defaultParams = `&instituteID=${this._tokenService.getUser.instituteId}&pageSize=${this.tableConfig.filter.PageSize}&pageNo=${this.pageNo - 1}&sort=${this.tableConfig.filter.Sort}`;
    let url;
    if (params) url = `${APIURL}${params}${defaultParams}`;
    else url = `${APIURL}${defaultParams}`;
    this._httpService._spinnerService.show();
    this._httpService.get(url).subscribe({
      next: (response) => {
        this.total = response.info.totalRecordsCount;
        this.applicationList = response.data;
      },
    }).add(() => this._httpService._spinnerService.hide());
  }
  onSortChange(sort: any) {
    if (sort?.direction && sort?.column) {
      switch (sort.column) {
        case "lookupName":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 3 : 2;
          break;
        case "lookupType.lookupTypeName":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 5 : 4;
          break;
        case "lookupValue":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 7 : 6;
          break;
        case "enterDate":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 9 : 8;
          break;
        case "lookupStatic":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 11 : 10;
          break;
        case "status":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 13 : 12;
          break;
        case "status123":
          this.tableConfig.filter.Sort = sort.direction === "desc" ? 15 : 14;
          break;
        default:
          break;
      }
    } else {
      this.tableConfig.filter.Sort = 1;
    }
  }

  onPageChange(page: number) {
    this.pageNo = page;
    this.getList();
  }
  initTableColumns() {
    this.tableColumns = [
      { key: "title", label: "Job Title" },
      { key: "fullName", label: "Teacher" },
      { key: "contact", label: "Contact" },
      { key: "requiredExperienceYears", label: "Experience" },
      { key: "address", label: "Address" },
      { key: "appliedOn", label: "Applied On", dateFormat: 'mediumDate' },
      { key: "cv", label: "CV" },
      { key: "status", label: "Status" },
      { key: "action", label: "Actions" },
    ];
  }
}
