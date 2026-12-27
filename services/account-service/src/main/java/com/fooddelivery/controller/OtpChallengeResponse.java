package com.fooddelivery.controller;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record OtpChallengeResponse(String challengeId, String message, String demoCode) {}
