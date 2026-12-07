package org.example.service;

import org.example.dto.AccountCatalogDto;
import org.example.dto.AccountLoadoutDto;
import org.example.dto.AccountLoadoutRequest;
import org.example.dto.PlayerProfileDto;
import org.example.entity.User;
import org.example.entity.UserProgressionWallet;
import org.example.entity.UserStageProgress;
import org.example.repository.GameSessionRepository;
import org.example.repository.HeroOwnershipRepository;
import org.example.repository.UserLoadoutRepository;
import org.example.repository.UserProgressionWalletRepository;
import org.example.repository.UserRepository;
import org.example.repository.UserStageProgressRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AccountProfileServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private UserLoadoutRepository userLoadoutRepository;
    @Mock private UserStageProgressRepository userStageProgressRepository;
    @Mock private GameSessionRepository gameSessionRepository;
    @Mock private UserProgressionWalletRepository walletRepository;
    @Mock private HeroOwnershipRepository heroOwnershipRepository;

    private RpgProgressionService progressionService;
    private AccountServiceImpl accountService;

    @BeforeEach
    void setUp() {
        progressionService = new RpgProgressionServiceImpl(userRepository);
        accountService = new AccountServiceImpl(
                userRepository,
                userLoadoutRepository,
                userStageProgressRepository,
                gameSessionRepository,
                progressionService,
                walletRepository,
                heroOwnershipRepository
        );
    }

    @Test
    void testGetProfileSuccessAndUsesAuthoritativeWalletHero() {
        Long userId = 10L;
        User user = new User();
        user.setUserId(userId);
        user.setUsername("hero10");
        user.setDisplayName("Hero Ten");
        user.setXpTotal(350);
        user.setLevelCurrent(3);
        user.setCoins(150);
        user.setStreakDays(5);

        UserProgressionWallet wallet = new UserProgressionWallet();
        wallet.setUserId(userId);
        wallet.setSelectedHeroCode("arcane_mage");

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userLoadoutRepository.findByUserUserId(userId)).thenReturn(Optional.empty());
        when(walletRepository.findById(userId)).thenReturn(Optional.of(wallet));

        UserStageProgress stage1 = new UserStageProgress();
        stage1.setClearCount(2);
        stage1.setBestScore(450);

        UserStageProgress stage2 = new UserStageProgress();
        stage2.setClearCount(1);
        stage2.setBestScore(620);

        when(userStageProgressRepository.countByUserUserIdAndClearCountGreaterThan(userId, 0)).thenReturn(2L);
        when(userStageProgressRepository.findByUserUserId(userId)).thenReturn(List.of(stage1, stage2));
        when(gameSessionRepository.countByUserUserId(userId)).thenReturn(5L);

        PlayerProfileDto profile = accountService.getProfile(userId);

        assertNotNull(profile);
        assertEquals(userId, profile.getUserId());
        assertEquals("arcane_mage", profile.getUnitCode());
        assertEquals("avatar1", profile.getAvatarKey());
        assertEquals("/ui/assets/ui/avatars/avatar-ts-1.png", profile.getAvatarUrl());
        assertEquals(3, profile.getLevelCurrent());
        assertEquals(350, profile.getXpTotal());
        assertEquals(2, profile.getStagesCleared());
        assertEquals(5, profile.getTotalBattles());
        assertEquals(620, profile.getBestScore());
    }

    @Test
    void testGetProfileSelfHealsLevelIfOutOfSync() {
        Long userId = 20L;
        User user = new User();
        user.setUserId(userId);
        user.setUsername("desynced");
        user.setDisplayName("Desynced Player");
        user.setXpTotal(1200);
        user.setLevelCurrent(1);
        user.setCoins(200);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userLoadoutRepository.findByUserUserId(userId)).thenReturn(Optional.empty());
        when(walletRepository.findById(userId)).thenReturn(Optional.empty());
        when(userStageProgressRepository.countByUserUserIdAndClearCountGreaterThan(userId, 0)).thenReturn(0L);
        when(userStageProgressRepository.findByUserUserId(userId)).thenReturn(List.of());
        when(gameSessionRepository.countByUserUserId(userId)).thenReturn(1L);

        PlayerProfileDto profile = accountService.getProfile(userId);

        assertEquals(5, profile.getLevelCurrent());
        assertEquals(5, user.getLevelCurrent());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testSaveLoadoutSupportsOwnedArcaneMageSyncsWalletAndFixesAvatarMapping() {
        Long userId = 30L;
        User user = new User();
        user.setUserId(userId);
        UserProgressionWallet wallet = new UserProgressionWallet();
        wallet.setUserId(userId);
        wallet.setSelectedHeroCode("warrior");

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(heroOwnershipRepository.existsByUserUserIdAndHeroCode(userId, "arcane_mage")).thenReturn(false);

        // Unowned arcane_mage is rejected cleanly
        AccountLoadoutRequest unownedMageReq = new AccountLoadoutRequest();
        unownedMageReq.setUserId(userId);
        unownedMageReq.setUnitCode("arcane_mage");
        unownedMageReq.setAvatarCode("avatar-ts-18");
        assertThrows(IllegalArgumentException.class, () -> accountService.saveLoadout(unownedMageReq));

        // Owned arcane_mage saves and syncs wallet + canonicalizes avatar-ts-18 -> avatar2 (Royal Lancer)
        when(heroOwnershipRepository.existsByUserUserIdAndHeroCode(userId, "arcane_mage")).thenReturn(true);
        when(userLoadoutRepository.findByUserUserId(userId)).thenReturn(Optional.empty());
        when(userLoadoutRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        when(walletRepository.findById(userId)).thenReturn(Optional.of(wallet));

        AccountLoadoutDto res = accountService.saveLoadout(unownedMageReq);
        assertEquals("arcane_mage", res.getUnitCode());
        assertEquals("avatar2", res.getAvatarCode());
        assertEquals("arcane_mage", wallet.getSelectedHeroCode());
        verify(walletRepository, times(1)).save(wallet);

        // Catalog matches canonical avatar sprites (avatar2 -> ts-18, avatar3 -> ts-8) and includes arcane_mage
        AccountCatalogDto catalog = accountService.getCatalog();
        assertEquals(4, catalog.getUnits().size());
        assertEquals("/ui/assets/ui/avatars/avatar-ts-18.png",
                catalog.getAvatars().stream().filter(a -> "avatar2".equals(a.getCode())).findFirst().orElseThrow().getImageUrl());
        assertEquals("/ui/assets/ui/avatars/avatar-ts-8.png",
                catalog.getAvatars().stream().filter(a -> "avatar3".equals(a.getCode())).findFirst().orElseThrow().getImageUrl());
    }
}
