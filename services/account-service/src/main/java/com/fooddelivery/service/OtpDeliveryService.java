package com.fooddelivery.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OtpDeliveryService {
    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate;
    private final String smtpHost;
    private final String smtpUsername;
    private final String smtpPassword;
    private final boolean smtpAuth;
    private final String emailFrom;
    private final String twilioAccountSid;
    private final String twilioAuthToken;
    private final String twilioFromNumber;

    public OtpDeliveryService(JavaMailSender mailSender, RestTemplateBuilder restTemplateBuilder,
                              @Value("${spring.mail.host:}") String smtpHost,
                              @Value("${spring.mail.username:}") String smtpUsername,
                              @Value("${spring.mail.password:}") String smtpPassword,
                              @Value("${spring.mail.properties.mail.smtp.auth:false}") boolean smtpAuth,
                              @Value("${app.auth.otp.email.from:}") String emailFrom,
                              @Value("${app.auth.otp.sms.twilio.account-sid:}") String twilioAccountSid,
                              @Value("${app.auth.otp.sms.twilio.auth-token:}") String twilioAuthToken,
                              @Value("${app.auth.otp.sms.twilio.from-number:}") String twilioFromNumber) {
        this.mailSender = mailSender;
        this.restTemplate = restTemplateBuilder.build();
        this.smtpHost = smtpHost;
        this.smtpUsername = smtpUsername;
        this.smtpPassword = smtpPassword;
        this.smtpAuth = smtpAuth;
        this.emailFrom = emailFrom;
        this.twilioAccountSid = twilioAccountSid;
        this.twilioAuthToken = twilioAuthToken;
        this.twilioFromNumber = twilioFromNumber;
    }

    public void ensureConfigured(String channel) {
        if (channel.equals("EMAIL")) {
            if (smtpHost.isBlank() || emailFrom.isBlank()
                    || (smtpAuth && (smtpUsername.isBlank() || smtpPassword.isBlank()))) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Email OTP delivery is not configured.");
            }
            return;
        }
        if (twilioAccountSid.isBlank() || twilioAuthToken.isBlank()
                || !twilioFromNumber.matches("^\\+[1-9]\\d{7,14}$")) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SMS OTP delivery is not configured.");
        }
    }

    public void deliver(String channel, String destination, String code) {
        ensureConfigured(channel);
        if (channel.equals("EMAIL")) {
            sendEmail(destination, code);
        } else {
            sendSms(destination, code);
        }
    }

    private void sendEmail(String destination, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(emailFrom);
        message.setTo(destination);
        message.setSubject("Your Food Delivery App sign-in code");
        message.setText("Your verification code is " + code + ". It expires in 5 minutes.");
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Email OTP delivery failed.", exception);
        }
    }

    private void sendSms(String destination, String code) {
        if (!destination.matches("^\\+[1-9]\\d{7,14}$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a mobile number in international format, such as +14155552671.");
        }

        String endpoint = "https://api.twilio.com/2010-04-01/Accounts/"
                + twilioAccountSid + "/Messages.json";
        HttpHeaders headers = new HttpHeaders();
        headers.setBasicAuth(twilioAccountSid, twilioAuthToken);
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("To", destination);
        form.add("From", twilioFromNumber);
        form.add("Body", "Your Food Delivery App verification code is " + code + ". It expires in 5 minutes.");

        try {
            restTemplate.postForEntity(endpoint, new HttpEntity<>(form, headers), String.class);
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "SMS OTP delivery failed.", exception);
        }
    }
}
