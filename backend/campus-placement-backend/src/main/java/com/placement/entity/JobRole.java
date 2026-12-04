package com.placement.entity;
import jakarta.persistence.*; import java.math.BigDecimal; import java.time.LocalDateTime; import java.time.Instant;
@Entity @Table(name="job_roles") public class JobRole{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(optional=false) @JoinColumn(name="company_id") private Company company;
 @Column(nullable=false) private String title; @Column(columnDefinition="TEXT") private String description,requiredSkills,selectionProcess,allowedDepartments,graduationYears;
 private String location; @Column(name="package_lpa") private BigDecimal packageLpa; private Integer openings; private LocalDateTime deadline;
 @Column(name="min_cgpa") private BigDecimal minCgpa; @Column(name="min_tenth") private BigDecimal minTenth; @Column(name="min_twelfth") private BigDecimal minTwelfth; @Column(name="min_diploma") private BigDecimal minDiploma;
 @Column(name="max_active_backlogs") private Integer maxActiveBacklogs; @Column(name="max_total_backlogs") private Integer maxTotalBacklogs;
 private boolean active=true; @Column(name="created_at",insertable=false,updatable=false) private Instant createdAt;
 public Long getId(){return id;} public Company getCompany(){return company;} public void setCompany(Company v){company=v;} public String getTitle(){return title;} public void setTitle(String v){title=v;}
 public String getDescription(){return description;} public void setDescription(String v){description=v;} public String getRequiredSkills(){return requiredSkills;} public void setRequiredSkills(String v){requiredSkills=v;}
 public String getLocation(){return location;} public void setLocation(String v){location=v;} public BigDecimal getPackageLpa(){return packageLpa;} public void setPackageLpa(BigDecimal v){packageLpa=v;}
 public Integer getOpenings(){return openings;} public void setOpenings(Integer v){openings=v;} public LocalDateTime getDeadline(){return deadline;} public void setDeadline(LocalDateTime v){deadline=v;}
 public BigDecimal getMinCgpa(){return minCgpa;} public void setMinCgpa(BigDecimal v){minCgpa=v;} public BigDecimal getMinTenth(){return minTenth;} public void setMinTenth(BigDecimal v){minTenth=v;}
 public BigDecimal getMinTwelfth(){return minTwelfth;} public void setMinTwelfth(BigDecimal v){minTwelfth=v;} public BigDecimal getMinDiploma(){return minDiploma;} public void setMinDiploma(BigDecimal v){minDiploma=v;}
 public Integer getMaxActiveBacklogs(){return maxActiveBacklogs;} public void setMaxActiveBacklogs(Integer v){maxActiveBacklogs=v;} public Integer getMaxTotalBacklogs(){return maxTotalBacklogs;} public void setMaxTotalBacklogs(Integer v){maxTotalBacklogs=v;}
 public String getAllowedDepartments(){return allowedDepartments;} public void setAllowedDepartments(String v){allowedDepartments=v;} public String getGraduationYears(){return graduationYears;} public void setGraduationYears(String v){graduationYears=v;}
 public String getSelectionProcess(){return selectionProcess;} public void setSelectionProcess(String v){selectionProcess=v;} public boolean isActive(){return active;} public void setActive(boolean v){active=v;} public Instant getCreatedAt(){return createdAt;}
}
