package org.example.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.dto.AccountCatalogDto;
import org.example.dto.AccountLoadoutDto;
import org.example.dto.AccountLoadoutRequest;
import org.example.dto.ApiResponse;
import org.example.dto.PlayerProfileDto;
import org.example.security.SecurityPrincipalUtils;
import org.example.service.AccountService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/account")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;

    @GetMapping("/options")
    public ApiResponse<AccountCatalogDto> getCatalog() {
        return ApiResponse.success(accountService.getCatalog());
    }

    @GetMapping("/loadout")
    public ApiResponse<AccountLoadoutDto> getLoadout(@RequestParam(required = false) Long userId, Authentication authentication) {
        Long ownerId = SecurityPrincipalUtils.resolveOwnerUserId(authentication, userId);
        return ApiResponse.success(accountService.getLoadout(ownerId));
    }

    @GetMapping("/profile")
    public ApiResponse<PlayerProfileDto> getProfile(@RequestParam(required = false) Long userId, Authentication authentication) {
        Long ownerId = SecurityPrincipalUtils.resolveOwnerUserId(authentication, userId);
        return ApiResponse.success(accountService.getProfile(ownerId));
    }

    @PutMapping("/loadout")
    public ApiResponse<AccountLoadoutDto> saveLoadout(@Valid @RequestBody AccountLoadoutRequest request,
                                                      Authentication authentication) {
        Long ownerId = SecurityPrincipalUtils.resolveOwnerUserId(authentication, request.getUserId());
        request.setUserId(ownerId);
        return ApiResponse.success(accountService.saveLoadout(request));
    }

    @ExceptionHandler(SecurityException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ApiResponse<Void> handleForbidden(SecurityException ex) {
        return ApiResponse.failure(ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getDefaultMessage())
                .filter(m -> m != null && !m.isBlank())
                .findFirst()
                .orElse("Du lieu tai khoan khong hop le");
        return ApiResponse.failure(msg);
    }

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleDomainError(RuntimeException ex) {
        return ApiResponse.failure(ex.getMessage() != null ? ex.getMessage() : "Yeu cau khong hop le");
    }

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ApiResponse<Void> handleUnexpectedError(Exception ex) {
        log.error("Unexpected error in AccountController", ex);
        return ApiResponse.failure("Da xay ra loi he thong, vui long thu lai sau");
    }
}
