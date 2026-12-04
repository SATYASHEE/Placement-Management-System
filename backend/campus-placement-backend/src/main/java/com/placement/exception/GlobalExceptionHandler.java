
package com.placement.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // HANDLE VALIDATION ERRORS
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> validation(
            MethodArgumentNotValidException e) {

        log.warn("Validation failed: {}", e.getMessage());

        List<String> details = e.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(x -> x.getField() + ": " + x.getDefaultMessage())
                .toList();

        return ResponseEntity.badRequest()
                .body(Map.of(
                        "timestamp", Instant.now(),
                        "status", 400,
                        "error", "Validation failed",
                        "details", details));
    }

    // HANDLE ALL OTHER ERRORS
    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> other(Exception e) {

        // Print the complete exception in Spring Boot terminal.
        log.error("========== BACKEND EXCEPTION ==========", e);

        int status = e instanceof org.springframework.web.server.ResponseStatusException r
                ? r.getStatusCode().value()
                : 500;

        String msg = e instanceof org.springframework.web.server.ResponseStatusException r
                ? r.getReason()
                : "An unexpected server error occurred";

        return ResponseEntity.status(status)
                .body(Map.of(
                        "timestamp", Instant.now(),
                        "status", status,
                        "error", msg == null ? "Request failed" : msg));
    }
}
