package com.fixora;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class FixoraApplication {

	public static void main(String[] args) {
		SpringApplication.run(FixoraApplication.class, args);
	}

}
