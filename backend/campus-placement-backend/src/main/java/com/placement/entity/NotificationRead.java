package com.placement.entity;
import jakarta.persistence.*;
@Entity @Table(name="notification_reads",uniqueConstraints=@UniqueConstraint(columnNames={"notification_id","user_id"}))
public class NotificationRead{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne @JoinColumn(name="notification_id") private Notification notification;
 @ManyToOne @JoinColumn(name="user_id") private User user;
 public Notification getNotification(){return notification;} public void setNotification(Notification v){notification=v;} public User getUser(){return user;} public void setUser(User v){user=v;}
}
