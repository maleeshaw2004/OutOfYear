
package com.fixora.ticket.dto;

import java.time.Instant;

import com.fixora.ticket.entity.TicketActivity;

public class TicketActivityResponse {

    private final Long id;
    private final Long ticketId;
    private final String actorFirstName;
    private final String actorLastName;
    private final String description;
    private final Instant happenedAt;

    public TicketActivityResponse(TicketActivity activity) {

        this.id = activity.getId();

        this.ticketId = activity.getTicket().getId();

        if (activity.getActor() != null) {
            this.actorFirstName =
                    activity.getActor().getFirstName();

            this.actorLastName =
                    activity.getActor().getLastName();
        } else {
            this.actorFirstName = null;
            this.actorLastName = null;
        }

        this.description = activity.getDescription();
        this.happenedAt = activity.getHappenedAt();
    }

    public Long getId() {
        return id;
    }

    public Long getTicketId() {
        return ticketId;
    }

    public String getActorFirstName() {
        return actorFirstName;
    }

    public String getActorLastName() {
        return actorLastName;
    }

    public String getDescription() {
        return description;
    }

    public Instant getHappenedAt() {
        return happenedAt;
    }
}
