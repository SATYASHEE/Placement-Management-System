package com.placement.entity;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name="application_history") public class ApplicationHistory{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(optional=false) @JoinColumn(name="application_id") private ApplicationRecord application;
 @SuppressWarnings("unused")
private String status; @Column(columnDefinition="TEXT") private String note; @Column(name="changed_at",insertable=false,updatable=false) private Instant changedAt;
 public void setApplication(ApplicationRecord v){application=v;} public void setStatus(String v){status=v;} public void setNote(String v){note=v;}
}
