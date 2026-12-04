package com.placement.entity;
import jakarta.persistence.*; import java.math.BigDecimal; import java.time.LocalDate;
@Entity @Table(name="student_profiles")
public class StudentProfile {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @OneToOne(optional=false) @JoinColumn(name="user_id",nullable=false,unique=true) private User user;
 private String phone,department,address,gender;
 @Column(name="graduation_year") private Integer graduationYear;
 @Column(name="date_of_birth") private LocalDate dateOfBirth;
 @Column(name="tenth_percentage") private BigDecimal tenthPercentage;
 @Column(name="twelfth_percentage") private BigDecimal twelfthPercentage;
 @Column(name="diploma_percentage") private BigDecimal diplomaPercentage;
 private BigDecimal cgpa;
 @Column(name="active_backlogs") private Integer activeBacklogs;
 @Column(name="total_backlogs") private Integer totalBacklogs;
 @Column(columnDefinition="TEXT") private String technicalSkills,programmingLanguages,projects,certifications,internships;
 public Long getId(){return id;} public User getUser(){return user;} public void setUser(User v){user=v;}
 public String getPhone(){return phone;} public void setPhone(String v){phone=v;}
 public String getDepartment(){return department;} public void setDepartment(String v){department=v;}
 public String getAddress(){return address;} public void setAddress(String v){address=v;}
 public String getGender(){return gender;} public void setGender(String v){gender=v;}
 public Integer getGraduationYear(){return graduationYear;} public void setGraduationYear(Integer v){graduationYear=v;}
 public LocalDate getDateOfBirth(){return dateOfBirth;} public void setDateOfBirth(LocalDate v){dateOfBirth=v;}
 public BigDecimal getTenthPercentage(){return tenthPercentage;} public void setTenthPercentage(BigDecimal v){tenthPercentage=v;}
 public BigDecimal getTwelfthPercentage(){return twelfthPercentage;} public void setTwelfthPercentage(BigDecimal v){twelfthPercentage=v;}
 public BigDecimal getDiplomaPercentage(){return diplomaPercentage;} public void setDiplomaPercentage(BigDecimal v){diplomaPercentage=v;}
 public BigDecimal getCgpa(){return cgpa;} public void setCgpa(BigDecimal v){cgpa=v;}
 public Integer getActiveBacklogs(){return activeBacklogs;} public void setActiveBacklogs(Integer v){activeBacklogs=v;}
 public Integer getTotalBacklogs(){return totalBacklogs;} public void setTotalBacklogs(Integer v){totalBacklogs=v;}
 public String getTechnicalSkills(){return technicalSkills;} public void setTechnicalSkills(String v){technicalSkills=v;}
 public String getProgrammingLanguages(){return programmingLanguages;} public void setProgrammingLanguages(String v){programmingLanguages=v;}
 public String getProjects(){return projects;} public void setProjects(String v){projects=v;}
 public String getCertifications(){return certifications;} public void setCertifications(String v){certifications=v;}
 public String getInternships(){return internships;} public void setInternships(String v){internships=v;}
}
