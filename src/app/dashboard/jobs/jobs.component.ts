import { Component } from '@angular/core';
import { HttpService } from '../../core/services/http.service';
import { HeaderService } from '../../core/services/header.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TableColumn, TableConfig } from '../../shared/components/table-advanced/table-advanced-interfaces';
import { catchError, debounceTime, distinctUntilChanged, forkJoin, of } from 'rxjs';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ModalMessageComponent } from '../../shared/components/modal-message/modal-message.component';
import { TokenStorageService } from '../../core/services/token-storage.service';

@Component({
  selector: 'app-jobs',
  templateUrl: './jobs.component.html',
  styleUrls: ['./jobs.component.scss']
})
export class JobsComponent {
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
  filterParams;
  filterForm: FormGroup;
  cities = [];
  districts = [];
  status = [];
  isFilter = false;
  constructor(
    private fb: FormBuilder,
    private _modalService: NgbModal,
    private _headerService: HeaderService,
    private _httpService: HttpService,
    private _tokenService: TokenStorageService
  ) {
    this._headerService.setTitle("Jobs");
  }
  ngOnInit() {
    this.initFilterForm();
    this.initTableColumns();
    this.getList();
    this.getLookups();
  }
  initFilterForm() {
    this.filterForm = this.fb.group({
      cityID: [null],
      districtID: [null],
      status: [null],
      fullTime: [true],
      online: [true],
    });
    this.filterForm.valueChanges
      .pipe(debounceTime(500), distinctUntilChanged())
      .subscribe((data) => {
        this.pageNo = 1;
        this.tableConfig = {
          ...this.tableConfig,
          ...{ filter: { ...this.tableConfig.filter, Sort: 1 } },
        };
        let formValues = this._httpService._helperService.trim(data);
        this.filterParams = new URLSearchParams(formValues).toString();
        this.getList(this.filterParams);
      });
  }
  toggleFilter() {
    this.isFilter = !this.isFilter;
  }
  getLookups() {
    this._httpService._spinnerService.show();
    const city = this._httpService.get(`2?Take=1000&parentId=${this._tokenService.getUser.instituteCountry}`, 'baseUrl1').pipe(catchError(error => of(error)));
    const dist = this._httpService.get(`3?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const status = this._httpService.get(`4?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    forkJoin([city, dist, status]).subscribe((data) => {
      this.cities = data[0].data;
      this.districts = data[1].data;
      this.status = data[2].data;
      this._httpService._spinnerService.hide();
    });
  }
  handleCityChnage(event) {
    this.filterForm.get('districtID').setValue(null);
    this.districts = [];
    this._httpService.get(`3?Take=1000&parentId=${event?.id || ''}`, 'baseUrl1').subscribe(response => {
      this.districts = response.data;
    })
  }
  resetFilterForm() {
    this.pageNo = 1;
    this.filterForm.reset();
    this.filterParams = "";
  }
  handleView(row) {
    this._httpService._helperService.navigateToRouteWithQueryString('/jobs/add-new-job', { queryParams: { jobId: row?.jobID, action: 'view' } })
  }
  handleEdit(row) {
    this._httpService._helperService.navigateToRouteWithQueryString('/jobs/add-new-job', { queryParams: { jobId: row?.jobID, action: 'edit' } })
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
        formData.append("JobId", row.jobID);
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
    let APIURL = `${this._httpService.apiUrl.Jobs.GetJobs}?`;
    let defaultParams = `&createdById=${this._tokenService.getUser.instituteId}&pageSize=${this.tableConfig.filter.PageSize}&pageNo=${this.pageNo - 1}&sort=${this.tableConfig.filter.Sort}`;
    let url;
    if (params) url = `${APIURL}${params}${defaultParams}`;
    else url = `${APIURL}${defaultParams}`;
    this._httpService._spinnerService.show();
    this._httpService.get(url).subscribe({
      next: (response) => {
        this.total = response.info.totalRecordsCount;
        this.jobList = response.data;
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
      { key: "position", label: "Position" },
      { key: "exp", label: "Experience" },
      { key: "createdAt", label: "Creation Date", dateFormat: 'mediumDate' },
      { key: "closedAt", label: "Deadline", dateFormat: 'mediumDate' },
      { key: "location", label: "Location" },
      { key: "jobType", label: "Job Type" },
      { key: "jobLocation", label: "Job Mobility" },
      { key: "noOfApplicants", label: "No Of Applicants" },
      { key: "status", label: "Status" },
      { key: "action", label: "Actions" },
    ];
  }
}
