package com.placement.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.math.BigDecimal;

@Entity
@Table(name = "applications", uniqueConstraints = @UniqueConstraint(columnNames = { "student_id", "job_role_id" }))
public class ApplicationRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;
    @ManyToOne(optional = false)
    @JoinColumn(name = "job_role_id")
    private JobRole jobRole;
    @Column(nullable = false)
    private String status = "Applied";
    @Column(name = "applied_at", insertable = false, updatable = false)
    private Instant appliedAt;
    @Column(name = "interview_score", precision = 6, scale = 2)
    private BigDecimal interviewScore;
    @Column(columnDefinition = "TEXT")
    private String remarks;

    public Long getId() {
        return id;
    }

    public User getStudent() {
        return student;
    }

    public void setStudent(User v) {
        student = v;
    }

    public JobRole getJobRole() {
        return jobRole;
    }

    public void setJobRole(JobRole v) {
        jobRole = v;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String v) {
        status = v;
    }

    public Instant getAppliedAt() {
        return appliedAt;
    }

    public BigDecimal getInterviewScore() {
        return interviewScore;
    }

    public void setInterviewScore(BigDecimal v) {
        interviewScore = v;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String v) {
        remarks = v;
    }
}
