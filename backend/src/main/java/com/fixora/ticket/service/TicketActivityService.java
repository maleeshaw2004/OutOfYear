
package com.fixora.ticket.service;

import com.fixora.entity.User;
import com.fixora.ticket.entity.MaintenanceTicket;
import com.fixora.ticket.entity.TicketActivity;
import com.fixora.ticket.repository.TicketActivityRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TicketActivityService {

    private final TicketActivityRepository activityRepository;

    public TicketActivityService(
            TicketActivityRepository activityRepository) {

        this.activityRepository = activityRepository;
    }

    // Save a new ticket activity

    public TicketActivity recordActivity(
            MaintenanceTicket ticket,
            User actor,
            String description) {

        if (ticket == null) {
            throw new IllegalArgumentException(
                    "Ticket is required."
            );
        }

        if (description == null || description.isBlank()) {
            throw new IllegalArgumentException(
                    "Activity description is required."
            );
        }

        TicketActivity activity = new TicketActivity();

        activity.setTicket(ticket);
        activity.setActor(actor);
        activity.setDescription(description.trim());

        return activityRepository.save(activity);
    }

    // Retrieve activities for a ticket

    public List<TicketActivity> getTicketActivities(Long ticketId) {

        return activityRepository
                .findByTicketIdOrderByHappenedAtAscIdAsc(ticketId);
    }
}
