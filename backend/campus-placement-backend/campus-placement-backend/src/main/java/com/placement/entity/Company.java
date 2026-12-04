package com.placement.entity;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name="companies") public class Company{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(nullable=false) private String name;
 private String logoText,logoColor,industry,website,location,hrEmail; @Column(columnDefinition="TEXT") private String description;
 private boolean active=true; @Column(name="created_at",insertable=false,updatable=false) private Instant createdAt;
 public Long getId(){return id;} public String getName(){return name;} public void setName(String v){name=v;}
 public String getLogoText(){return logoText;} public void setLogoText(String v){logoText=v;} public String getLogoColor(){return logoColor;} public void setLogoColor(String v){logoColor=v;}
 public String getIndustry(){return industry;} public void setIndustry(String v){industry=v;} public String getWebsite(){return website;} public void setWebsite(String v){website=v;}
 public String getLocation(){return location;} public void setLocation(String v){location=v;} public String getHrEmail(){return hrEmail;} public void setHrEmail(String v){hrEmail=v;}
 public String getDescription(){return description;} public void setDescription(String v){description=v;} public boolean isActive(){return active;} public void setActive(boolean v){active=v;} public Instant getCreatedAt(){return createdAt;}
}
