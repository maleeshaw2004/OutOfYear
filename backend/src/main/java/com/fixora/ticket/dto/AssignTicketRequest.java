package com.fixora.ticket.dto;

import java.time.LocalDate;

public record AssignTicketRequest(Long technicianId, LocalDate dueDate, String priority,
                                  Integer estimatedMinutes, String note) {}
