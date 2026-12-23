package com.fixora.technician;

import com.fixora.dto.TechnicianRegistrationRequest;
import com.fixora.dto.TechnicianRegistrationResponse;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class TechnicianController {

    private final TechnicianService technicianService;

    public TechnicianController(
            TechnicianService technicianService) {

        this.technicianService = technicianService;
    }

    @PostMapping(
            value = "/register/technician",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public TechnicianRegistrationResponse registerTechnician(

            @ModelAttribute
            TechnicianRegistrationRequest request) {

        return technicianService.registerTechnician(request);
    }
}