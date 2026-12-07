package org.example.service;

import org.example.dto.AccountCatalogDto;
import org.example.dto.AccountLoadoutDto;
import org.example.dto.AccountLoadoutRequest;
import org.example.dto.AccountOptionDto;
import org.example.dto.LevelProgressDto;
import org.example.dto.PlayerProfileDto;
import org.example.entity.User;
import org.example.entity.UserLoadout;
import org.example.entity.UserProgressionWallet;
import org.example.entity.UserStageProgress;
import org.example.repository.GameSessionRepository;
import org.example.repository.HeroOwnershipRepository;
import org.example.repository.UserLoadoutRepository;
import org.example.repository.UserProgressionWalletRepository;
import org.example.repository.UserRepository;
import org.example.repository.UserStageProgressRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

@Service
public class AccountServiceImpl implements AccountService {

    private static final Set<String> STARTER_UNITS = Set.of("warrior", "lancer", "archer");
    private static final Set<String> ALLOWED_UNITS = Set.of("warrior", "lancer", "archer", "arcane_mage");
    private static final Set<String> ALLOWED_AVATARS = Set.of("avatar1", "avatar2", "avatar3", "avatar-a", "avatar-b", "avatar-c");

    private final UserRepository userRepository;
    private final UserLoadoutRepository userLoadoutRepository;
    private final UserStageProgressRepository userStageProgressRepository;
    private final GameSessionRepository gameSessionRepository;
    private final RpgProgressionService rpgProgressionService;
    private final UserProgressionWalletRepository walletRepository;
    private final HeroOwnershipRepository heroOwnershipRepository;

    public AccountServiceImpl(
            UserRepository userRepository,
            UserLoadoutRepository userLoadoutRepository,
            UserStageProgressRepository userStageProgressRepository,
            GameSessionRepository gameSessionRepository,
            RpgProgressionService rpgProgressionService
    ) {
        this(userRepository, userLoadoutRepository, userStageProgressRepository,
                gameSessionRepository, rpgProgressionService, null, null);
    }

    @Autowired
    public AccountServiceImpl(
            UserRepository userRepository,
            UserLoadoutRepository userLoadoutRepository,
            UserStageProgressRepository userStageProgressRepository,
            GameSessionRepository gameSessionRepository,
            RpgProgressionService rpgProgressionService,
            UserProgressionWalletRepository walletRepository,
            HeroOwnershipRepository heroOwnershipRepository
    ) {
        this.userRepository = userRepository;
        this.userLoadoutRepository = userLoadoutRepository;
        this.userStageProgressRepository = userStageProgressRepository;
        this.gameSessionRepository = gameSessionRepository;
        this.rpgProgressionService = rpgProgressionService;
        this.walletRepository = walletRepository;
        this.heroOwnershipRepository = heroOwnershipRepository;
    }

    @Override
    @Transactional
    public PlayerProfileDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay user voi id = " + userId));

        int xpTotal = user.getXpTotal() != null ? user.getXpTotal() : 0;
        LevelProgressDto levelProgress = rpgProgressionService.getLevelProgress(xpTotal);

        if (user.getLevelCurrent() == null || !user.getLevelCurrent().equals(levelProgress.getLevel())) {
            user.setLevelCurrent(levelProgress.getLevel());
            userRepository.save(user);
        }

        AccountLoadoutDto loadout = getLoadout(userId);
        long stagesCleared = userStageProgressRepository.countByUserUserIdAndClearCountGreaterThan(userId, 0);

        List<UserStageProgress> userStages = userStageProgressRepository.findByUserUserId(userId);
        int bestScore = userStages.stream()
                .map(s -> s.getBestScore() != null ? s.getBestScore() : 0)
                .max(Integer::compareTo)
                .orElse(0);

        long totalBattles = gameSessionRepository.countByUserUserId(userId);

        String resolvedAvatarUrl = user.getAvatarUrl();
        if (resolvedAvatarUrl == null || resolvedAvatarUrl.isBlank()) {
            resolvedAvatarUrl = resolveAvatarImageUrl(loadout.getAvatarCode());
        }

        return PlayerProfileDto.builder()
                .userId(user.getUserId())
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .avatarUrl(resolvedAvatarUrl)
                .unitCode(loadout.getUnitCode())
                .avatarKey(loadout.getAvatarCode())
                .levelCurrent(levelProgress.getLevel())
                .xpTotal(xpTotal)
                .xpCurrentInLevel(levelProgress.getXpCurrentInLevel())
                .xpNeededForNextLevel(levelProgress.getXpNeededForNextLevel())
                .levelProgressPercent(levelProgress.getProgressPercent())
                .coins(user.getCoins() != null ? user.getCoins() : 0)
                .streakDays(user.getStreakDays() != null ? user.getStreakDays() : 0)
                .stagesCleared((int) stagesCleared)
                .totalBattles((int) totalBattles)
                .bestScore(bestScore)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AccountCatalogDto getCatalog() {
        return AccountCatalogDto.builder()
                .units(List.of(
                        AccountOptionDto.builder().code("warrior").name("Warrior").imageUrl("/ui/assets/ui/avatars/avatar-ts-1.png").role("Cận chiến chủ lực").note("Sát thương ổn định, animation đầy đủ nhất cho Boss Hunt.").build(),
                        AccountOptionDto.builder().code("lancer").name("Lancer").imageUrl("/ui/assets/ui/avatars/avatar-ts-18.png").role("Phòng tuyến / phản đòn").note("Giữ nhịp giao tranh, hợp với state Guard và counter.").build(),
                        AccountOptionDto.builder().code("archer").name("Archer").imageUrl("/ui/assets/ui/avatars/avatar-ts-8.png").role("Tầm xa / áp lực mục tiêu").note("Dùng shoot animation để tạo cảm giác đánh boss từ xa.").build(),
                        AccountOptionDto.builder().code("arcane_mage").name("Arcane Mage").imageUrl("/ui/assets/ui/avatars/portrait-hero-arcane_mage.png").role("Pháp sư nguyên tố").note("Mở khóa qua Stage 1 + Topic Words, chuyên phép thuật & phá khiên.").build()
                ))
                .avatars(List.of(
                        AccountOptionDto.builder().code("avatar1").name("Knight Warrior").imageUrl("/ui/assets/ui/avatars/avatar-ts-1.png").build(),
                        AccountOptionDto.builder().code("avatar2").name("Royal Lancer").imageUrl("/ui/assets/ui/avatars/avatar-ts-18.png").build(),
                        AccountOptionDto.builder().code("avatar3").name("Elven Archer").imageUrl("/ui/assets/ui/avatars/avatar-ts-8.png").build()
                ))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AccountLoadoutDto getLoadout(Long userId) {
        userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay user voi id = " + userId));

        Optional<UserLoadout> entityLoadout = userLoadoutRepository.findByUserUserId(userId);
        String avatarCode = entityLoadout
                .map(l -> canonicalizeAvatar(normalize(l.getAvatarCode())))
                .filter(a -> !a.isBlank())
                .orElse("avatar1");

        // Authoritative hero source of truth: UserProgressionWallet (D-07 / CF-25), fallback to legacy UserLoadout
        String unitCode = null;
        if (walletRepository != null) {
            unitCode = walletRepository.findById(userId)
                    .map(w -> normalize(w.getSelectedHeroCode()))
                    .filter(ALLOWED_UNITS::contains)
                    .orElse(null);
        }
        if (unitCode == null) {
            unitCode = entityLoadout
                    .map(l -> normalize(l.getUnitCode()))
                    .filter(ALLOWED_UNITS::contains)
                    .orElse("warrior");
        }

        return AccountLoadoutDto.builder()
                .userId(userId)
                .unitCode(unitCode)
                .avatarCode(avatarCode)
                .build();
    }

    @Override
    @Transactional
    public AccountLoadoutDto saveLoadout(AccountLoadoutRequest request) {
        String unitCode = normalize(request.getUnitCode());
        String avatarCode = canonicalizeAvatar(normalize(request.getAvatarCode()));
        String dbAvatarCode = toDbAvatarKey(avatarCode);
        if (!ALLOWED_UNITS.contains(unitCode)) {
            throw new IllegalArgumentException("Unit code khong hop le: " + request.getUnitCode());
        }
        if (!ALLOWED_AVATARS.contains(avatarCode)) {
            throw new IllegalArgumentException("Avatar code khong hop le: " + request.getAvatarCode());
        }

        User user = resolveUserForLoadoutSave(request.getUserId());

        if (!STARTER_UNITS.contains(unitCode) && heroOwnershipRepository != null
                && !heroOwnershipRepository.existsByUserUserIdAndHeroCode(user.getUserId(), unitCode)) {
            throw new IllegalArgumentException("Hero " + unitCode + " chua duoc mo khoa.");
        }

        UserLoadout loadout = userLoadoutRepository.findByUserUserId(user.getUserId())
                .orElseGet(() -> {
                    UserLoadout created = new UserLoadout();
                    created.setUser(user);
                    return created;
                });
        loadout.setUnitCode(unitCode);
        loadout.setAvatarCode(dbAvatarCode);
        UserLoadout saved = userLoadoutRepository.saveAndFlush(loadout);

        // Keep authoritative progression wallet synchronized (D-07 / CF-25)
        if (walletRepository != null) {
            walletRepository.findById(user.getUserId()).ifPresent(wallet -> {
                if (!unitCode.equalsIgnoreCase(wallet.getSelectedHeroCode())) {
                    wallet.setSelectedHeroCode(unitCode);
                    walletRepository.save(wallet);
                }
            });
        }

        return AccountLoadoutDto.builder()
                .userId(user.getUserId())
                .unitCode(normalize(saved.getUnitCode()))
                .avatarCode(canonicalizeAvatar(normalize(saved.getAvatarCode())))
                .build();
    }

    private User resolveUserForLoadoutSave(Long requestedUserId) {
        if (requestedUserId == null || requestedUserId <= 0) {
            throw new IllegalArgumentException("Thieu userId hop le khi luu loadout");
        }
        return userRepository.findById(requestedUserId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay user voi id = " + requestedUserId));
    }

    private String normalize(String input) {
        return input == null ? "" : input.trim().toLowerCase(Locale.ROOT);
    }

    private String canonicalizeAvatar(String input) {
        return switch (input) {
            case "avatar-ts-1", "avatar-a", "avatar1" -> "avatar1";
            case "avatar-ts-18", "avatar-b", "avatar2" -> "avatar2";
            case "avatar-ts-8", "avatar-c", "avatar3" -> "avatar3";
            default -> input;
        };
    }

    private String toDbAvatarKey(String input) {
        return switch (canonicalizeAvatar(input)) {
            case "avatar1" -> "avatar-a";
            case "avatar2" -> "avatar-b";
            case "avatar3" -> "avatar-c";
            default -> input;
        };
    }

    private String resolveAvatarImageUrl(String avatarCode) {
        return switch (canonicalizeAvatar(normalize(avatarCode))) {
            case "avatar2" -> "/ui/assets/ui/avatars/avatar-ts-18.png";
            case "avatar3" -> "/ui/assets/ui/avatars/avatar-ts-8.png";
            default -> "/ui/assets/ui/avatars/avatar-ts-1.png";
        };
    }
}
