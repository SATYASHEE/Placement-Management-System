package com.placement.entity;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name="notifications") public class Notification{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; private String type,title;
 @Column(columnDefinition="TEXT") private String message; private String audience;
 @Column(name="created_at",insertable=false,updatable=false) private Instant createdAt;
 public Long getId(){return id;} public String getType(){return type;} public void setType(String v){type=v;} public String getTitle(){return title;} public void setTitle(String v){title=v;}
 public String getMessage(){return message;} public void setMessage(String v){message=v;} public String getAudience(){return audience;} public void setAudience(String v){audience=v;} public Instant getCreatedAt(){return createdAt;}
}
