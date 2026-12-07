package org.example.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe sliding-window login rate limiter keyed by client IP and normalized account identifier.
 */
@Component
public class LoginRateLimiter {

    private static final int MAX_TRACKED_KEYS = 10_000;

    private final int maxAttempts;
    private final long windowSeconds;
    private final long lockoutSeconds;
    private final Clock clock;

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();

    private static final class Bucket {
        final Deque<Long> failures = new ArrayDeque<>();
        long lockedUntilEpochSec = 0L;
        long lastTouchedEpochSec = 0L;
    }

    @Autowired
    public LoginRateLimiter(
            @Value("${app.security.login-max-attempts:5}") int maxAttempts,
            @Value("${app.security.login-window-minutes:15}") long windowMinutes,
            @Value("${app.security.login-lockout-minutes:15}") long lockoutMinutes
    ) {
        this(maxAttempts, windowMinutes * 60L, lockoutMinutes * 60L, Clock.systemUTC());
    }

    public LoginRateLimiter(int maxAttempts, long windowSeconds, long lockoutSeconds, Clock clock) {
        this.maxAttempts = Math.max(1, maxAttempts);
        this.windowSeconds = Math.max(1L, windowSeconds);
        this.lockoutSeconds = Math.max(1L, lockoutSeconds);
        this.clock = clock != null ? clock : Clock.systemUTC();
    }

    public void checkAllowed(String clientIp, String identifier) {
        long now = Instant.now(clock).getEpochSecond();
        checkKey(normalizeIpKey(clientIp), now);
        checkKey(normalizeAccountKey(identifier), now);
    }

    public void recordFailure(String clientIp, String identifier) {
        long now = Instant.now(clock).getEpochSecond();
        evictIfNeeded(now);
        recordFailureKey(normalizeIpKey(clientIp), now);
        recordFailureKey(normalizeAccountKey(identifier), now);
    }

    public void recordSuccess(String clientIp, String identifier) {
        String acctKey = normalizeAccountKey(identifier);
        if (acctKey != null) {
            buckets.remove(acctKey);
        }
        // Keep IP key cleared only if it was not locked by other accounts
        String ipKey = normalizeIpKey(clientIp);
        if (ipKey != null) {
            buckets.computeIfPresent(ipKey, (k, bucket) -> {
                synchronized (bucket) {
                    bucket.failures.clear();
                    bucket.lockedUntilEpochSec = 0L;
                    return null;
                }
            });
        }
    }

    private void checkKey(String key, long now) {
        if (key == null) {
            return;
        }
        Bucket bucket = buckets.get(key);
        if (bucket == null) {
            return;
        }
        synchronized (bucket) {
            pruneOld(bucket, now);
            if (bucket.lockedUntilEpochSec > now) {
                long retryAfter = bucket.lockedUntilEpochSec - now;
                throw new TooManyRequestsException(
                        "Qua nhieu lan dang nhap that bai. Vui long thu lai sau " + retryAfter + " giay.",
                        retryAfter
                );
            }
        }
    }

    private void recordFailureKey(String key, long now) {
        if (key == null) {
            return;
        }
        Bucket bucket = buckets.computeIfAbsent(key, k -> new Bucket());
        synchronized (bucket) {
            pruneOld(bucket, now);
            bucket.failures.addLast(now);
            bucket.lastTouchedEpochSec = now;
            if (bucket.failures.size() >= maxAttempts) {
                bucket.lockedUntilEpochSec = Math.max(bucket.lockedUntilEpochSec, now + lockoutSeconds);
            }
        }
    }

    private void pruneOld(Bucket bucket, long now) {
        long cutoff = now - windowSeconds;
        while (!bucket.failures.isEmpty() && bucket.failures.peekFirst() <= cutoff) {
            bucket.failures.pollFirst();
        }
    }

    private void evictIfNeeded(long now) {
        if (buckets.size() < MAX_TRACKED_KEYS) {
            return;
        }
        long staleThreshold = now - Math.max(windowSeconds, lockoutSeconds);
        for (Map.Entry<String, Bucket> entry : buckets.entrySet()) {
            Bucket b = entry.getValue();
            synchronized (b) {
                if (b.lockedUntilEpochSec <= now && b.lastTouchedEpochSec < staleThreshold) {
                    buckets.remove(entry.getKey(), b);
                }
            }
        }
    }

    private static String normalizeIpKey(String clientIp) {
        if (clientIp == null || clientIp.isBlank()) {
            return null;
        }
        return "ip:" + clientIp.trim().toLowerCase(Locale.ROOT);
    }

    private static String normalizeAccountKey(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return null;
        }
        return "acct:" + identifier.trim().toLowerCase(Locale.ROOT);
    }
}
