package com.placement.entity;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="users")
public class User {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(name="full_name",nullable=false) private String fullName;
 @Column(nullable=false,unique=true) private String email;
 @Column(name="registration_number",unique=true) private String registrationNumber;
 @Column(name="password_hash",nullable=false) private String passwordHash;
 @Column(nullable=false) private String role;
 @Column(nullable=false) private boolean active=true;
 @Column(name="created_at",insertable=false,updatable=false) private Instant createdAt;
 public Long getId(){return id;} public String getFullName(){return fullName;} public void setFullName(String v){fullName=v;}
 public String getEmail(){return email;} public void setEmail(String v){email=v;}
 public String getRegistrationNumber(){return registrationNumber;} public void setRegistrationNumber(String v){registrationNumber=v;}
 public String getPasswordHash(){return passwordHash;} public void setPasswordHash(String v){passwordHash=v;}
 public String getRole(){return role;} public void setRole(String v){role=v;}
 public boolean isActive(){return active;} public void setActive(boolean v){active=v;}
 public Instant getCreatedAt(){return createdAt;}
}
