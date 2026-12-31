
package com.fixora.ticket.entity;

import com.fixora.entity.User;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "ticket_activity")
public class TicketActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false)
    private MaintenanceTicket ticket;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    private User actor;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "happened_at", nullable = false)
    private Instant happenedAt;

    @PrePersist
    protected void onCreate() {
        if (happenedAt == null) {
            happenedAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public MaintenanceTicket getTicket() {
        return ticket;
    }

    public void setTicket(MaintenanceTicket ticket) {
        this.ticket = ticket;
    }

    public User getActor() {
        return actor;
    }

    public void setActor(User actor) {
        this.actor = actor;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Instant getHappenedAt() {
        return happenedAt;
    }

    public void setHappenedAt(Instant happenedAt) {
        this.happenedAt = happenedAt;
    }
}
