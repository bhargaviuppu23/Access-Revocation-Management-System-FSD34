package com.accessrevocation.entity;

import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "access_history")
public class AccessHistory {

    @Id
    private String id;

    @Indexed
    private String targetUserId;

    private String targetUserName;

    private String targetUserEmail;

    private AccessAction action;

    private AccessStatus previousStatus;

    private AccessStatus newStatus;

    private String performedBy;

    private String performedById;

    private String performedByName;

    @Indexed
    private Instant timestamp;

    private String remarks;

    public AccessHistory() {
    }

    public AccessHistory(
            String targetUserId,
            String targetUserName,
            String targetUserEmail,
            AccessAction action,
            AccessStatus previousStatus,
            AccessStatus newStatus,
            String performedBy,
            String performedById,
            String performedByName,
            Instant timestamp,
            String remarks
    ) {
        this.targetUserId = targetUserId;
        this.targetUserName = targetUserName;
        this.targetUserEmail = targetUserEmail;
        this.action = action;
        this.previousStatus = previousStatus;
        this.newStatus = newStatus;
        this.performedBy = performedBy;
        this.performedById = performedById;
        this.performedByName = performedByName;
        this.timestamp = timestamp;
        this.remarks = remarks;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTargetUserId() {
        return targetUserId;
    }

    public void setTargetUserId(String targetUserId) {
        this.targetUserId = targetUserId;
    }

    public String getTargetUserName() {
        return targetUserName;
    }

    public void setTargetUserName(String targetUserName) {
        this.targetUserName = targetUserName;
    }

    public String getTargetUserEmail() {
        return targetUserEmail;
    }

    public void setTargetUserEmail(String targetUserEmail) {
        this.targetUserEmail = targetUserEmail;
    }

    public AccessAction getAction() {
        return action;
    }

    public void setAction(AccessAction action) {
        this.action = action;
    }

    public AccessStatus getPreviousStatus() {
        return previousStatus;
    }

    public void setPreviousStatus(AccessStatus previousStatus) {
        this.previousStatus = previousStatus;
    }

    public AccessStatus getNewStatus() {
        return newStatus;
    }

    public void setNewStatus(AccessStatus newStatus) {
        this.newStatus = newStatus;
    }

    public String getPerformedBy() {
        return performedBy;
    }

    public void setPerformedBy(String performedBy) {
        this.performedBy = performedBy;
    }

    public String getPerformedById() {
        return performedById;
    }

    public void setPerformedById(String performedById) {
        this.performedById = performedById;
    }

    public String getPerformedByName() {
        return performedByName;
    }

    public void setPerformedByName(String performedByName) {
        this.performedByName = performedByName;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Instant timestamp) {
        this.timestamp = timestamp;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
