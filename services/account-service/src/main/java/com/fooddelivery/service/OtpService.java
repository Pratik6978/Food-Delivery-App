package com.fooddelivery.service;

import com.fooddelivery.controller.OtpChallengeResponse;
import com.fooddelivery.controller.OtpRequest;
import com.fooddelivery.controller.OtpVerificationRequest;
import com.fooddelivery.controller.PasswordResetCompletionRequest;
import com.fooddelivery.model.User;
import com.fooddelivery.repository.UserRepository;
import com.fooddelivery.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Service
public class OtpService {
    private static final Logger log = LoggerFactory.getLogger(OtpService.class);

    private static final Duration OTP_LIFETIME = Duration.ofMinutes(5);
    private static final Duration REQUEST_COOLDOWN = Duration.ofSeconds(30);
    private static final int MAX_ATTEMPTS = 5;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final OtpDeliveryService otpDeliveryService;
    private final boolean demoCodeInResponse;
    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentMap<String, PendingOtp> challenges = new ConcurrentHashMap<>();
    private final ConcurrentMap<String, Instant> lastRequests = new ConcurrentHashMap<>();

    public OtpService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                      JwtTokenProvider jwtTokenProvider, OtpDeliveryService otpDeliveryService,
                      @Value("${app.auth.otp.demo-code-in-response:false}") boolean demoCodeInResponse) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.otpDeliveryService = otpDeliveryService;
        this.demoCodeInResponse = demoCodeInResponse;
    }

    public OtpChallengeResponse requestOtp(OtpRequest request) {
        return requestOtp(request, ChallengePurpose.LOGIN);
    }

    public OtpChallengeResponse requestPasswordResetOtp(OtpRequest request) {
        return requestOtp(request, ChallengePurpose.PASSWORD_RESET);
    }

    private OtpChallengeResponse requestOtp(OtpRequest request, ChallengePurpose purpose) {
        String channel = request.channel().trim().toUpperCase(Locale.ROOT);
        if (!channel.equals("EMAIL") && !channel.equals("MOBILE")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose email or mobile OTP.");
        }

        String identifier = request.identifier().trim();
        if (channel.equals("EMAIL") && !identifier.contains("@")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email address.");
        }
        if (channel.equals("MOBILE") && identifier.replaceAll("\\D", "").length() < 7) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid mobile number.");
        }
        String deliveryIdentifier = channel.equals("MOBILE")
                ? normalizeIdentifier(channel, identifier)
                : identifier;
        if (!demoCodeInResponse && channel.equals("MOBILE")
                && !deliveryIdentifier.matches("^\\+[1-9]\\d{7,14}$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a mobile number in international format, such as +14155552671.");
        }
        if (!demoCodeInResponse) otpDeliveryService.ensureConfigured(channel);

        Instant now = Instant.now();
        purgeExpired(now);
        String rateLimitKey = channel + ":" + normalizeIdentifier(channel, identifier);
        boolean[] allowed = {true};
        lastRequests.compute(rateLimitKey, (key, previous) -> {
            if (previous != null && now.isBefore(previous.plus(REQUEST_COOLDOWN))) {
                allowed[0] = false;
                return previous;
            }
            return now;
        });
        if (!allowed[0]) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Wait 30 seconds before requesting another code.");
        }

        String challengeId = UUID.randomUUID().toString();
        String code = String.format(Locale.ROOT, "%06d", secureRandom.nextInt(1_000_000));
        Optional<User> account = findUser(channel, identifier)
                .filter(user -> Boolean.TRUE.equals(user.isActive()));
        PendingOtp pending = new PendingOtp(account.map(User::getId).orElse(null),
                passwordEncoder.encode(challengeId + ":" + code), now.plus(OTP_LIFETIME), purpose);
        challenges.put(challengeId, pending);
        if (!demoCodeInResponse && account.isPresent()) {
            try {
                otpDeliveryService.deliver(channel, deliveryIdentifier, code);
            } catch (RuntimeException exception) {
                challenges.remove(challengeId, pending);
                lastRequests.remove(rateLimitKey, now);
                throw exception;
            }
        }
        log.info("OTP challenge issued, purpose={} channel={}", purpose, channel);

        return new OtpChallengeResponse(challengeId,
                demoCodeInResponse
                        ? "Local demo only: no email or SMS is sent. Use the code shown below; it expires in 5 minutes."
                        : "If an account matches, a code was sent. It expires in 5 minutes.",
                demoCodeInResponse ? code : null);
    }

    public Map<String, String> verifyOtp(OtpVerificationRequest request) {
        PendingOtp pending = consumeChallenge(
                request.challengeId(), request.code(), ChallengePurpose.LOGIN);
        if (pending.userId == null) throw invalidOtp();
        User user = userRepository.findById(pending.userId)
                .filter(account -> Boolean.TRUE.equals(account.isActive()))
                .orElseThrow(OtpService::invalidOtp);
        String token = jwtTokenProvider.generateTokenForUsername(user.getEmail());
        log.info("OTP verified, userId={}", user.getId());
        return Map.of("token", token);
    }

    public void resetPassword(PasswordResetCompletionRequest request) {
        PendingOtp pending = consumeChallenge(
                request.challengeId(), request.code(), ChallengePurpose.PASSWORD_RESET);
        if (pending.userId == null) throw invalidOtp();
        User user = userRepository.findById(pending.userId)
                .filter(account -> Boolean.TRUE.equals(account.isActive()))
                .orElseThrow(OtpService::invalidOtp);
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        log.info("Password reset completed, userId={}", user.getId());
    }

    private PendingOtp consumeChallenge(String challengeId, String code, ChallengePurpose purpose) {
        PendingOtp pending = challenges.get(challengeId);
        if (pending == null) throw invalidOtp();

        synchronized (pending) {
            if (pending.purpose != purpose) throw invalidOtp();
            if (!pending.expiresAt.isAfter(Instant.now()) || pending.attempts >= MAX_ATTEMPTS) {
                challenges.remove(challengeId, pending);
                throw invalidOtp();
            }
            pending.attempts++;
            if (!passwordEncoder.matches(challengeId + ":" + code, pending.codeHash)) {
                if (pending.attempts >= MAX_ATTEMPTS) challenges.remove(challengeId, pending);
                throw invalidOtp();
            }
            challenges.remove(challengeId, pending);
        }
        return pending;
    }

    private Optional<User> findUser(String channel, String identifier) {
        if (channel.equals("EMAIL")) {
            return userRepository.findByEmailIgnoreCase(identifier.toLowerCase(Locale.ROOT));
        }
        return userRepository.findByPhone(identifier)
                .or(() -> userRepository.findByPhone(identifier.replaceAll("[\\s()-]", "")));
    }

    private String normalizeIdentifier(String channel, String identifier) {
        return channel.equals("EMAIL")
                ? identifier.toLowerCase(Locale.ROOT)
                : identifier.replaceAll("[^\\d+]", "");
    }

    private void purgeExpired(Instant now) {
        challenges.entrySet().removeIf(entry -> !entry.getValue().expiresAt.isAfter(now));
        lastRequests.entrySet().removeIf(entry -> entry.getValue().isBefore(now.minus(REQUEST_COOLDOWN)));
    }

    private static ResponseStatusException invalidOtp() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired verification code.");
    }

    private static final class PendingOtp {
        private final Long userId;
        private final String codeHash;
        private final Instant expiresAt;
        private final ChallengePurpose purpose;
        private int attempts;

        private PendingOtp(Long userId, String codeHash, Instant expiresAt, ChallengePurpose purpose) {
            this.userId = userId;
            this.codeHash = codeHash;
            this.expiresAt = expiresAt;
            this.purpose = purpose;
        }
    }

    private enum ChallengePurpose {
        LOGIN,
        PASSWORD_RESET
    }
}
