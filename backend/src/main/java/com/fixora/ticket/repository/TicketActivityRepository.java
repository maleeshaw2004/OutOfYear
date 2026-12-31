
package com.fixora.ticket.repository;

import com.fixora.ticket.entity.TicketActivity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TicketActivityRepository
        extends JpaRepository<TicketActivity, Long> {

    List<TicketActivity> findByTicketIdOrderByHappenedAtAscIdAsc(
            Long ticketId
    );
}
