package org.example.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.ApiResponse;
import org.example.dto.AscensionTowerBlessingRequest;
import org.example.dto.AscensionTowerStartRequest;
import org.example.dto.AscensionTowerStateDto;
import org.example.security.SecurityPrincipalUtils;
import org.example.service.AscensionTowerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/tower")
@RequiredArgsConstructor
public class AscensionTowerController {

    private final AscensionTowerService ascensionTowerService;

    @GetMapping("/state")
    public ApiResponse<AscensionTowerStateDto> getTowerState(@RequestParam(required = false) Long userId,
                                                             Authentication authentication) {
        Long ownerId = SecurityPrincipalUtils.resolveOwnerUserId(authentication, userId);
        return ApiResponse.<AscensionTowerStateDto>builder()
                .success(true)
                .message("Lay trang thai Thap Vo Tan thanh cong")
                .data(ascensionTowerService.getTowerState(ownerId))
                .build();
    }

    @PostMapping("/start")
    public ApiResponse<AscensionTowerStateDto> startTowerRun(@Valid @RequestBody(required = false) AscensionTowerStartRequest request,
                                                             Authentication authentication) {
        Long requestedUserId = request != null ? request.getUserId() : null;
        Long ownerId = SecurityPrincipalUtils.resolveOwnerUserId(authentication, requestedUserId);
        String heroCode = request != null ? request.getHeroCode() : "warrior";
        return ApiResponse.<AscensionTowerStateDto>builder()
                .success(true)
                .message("Khoi tao / tiep tuc Thap Vo Tan thanh cong")
                .data(ascensionTowerService.startOrResumeRun(ownerId, heroCode))
                .build();
    }

    @PostMapping("/choose-blessing")
    public ApiResponse<AscensionTowerStateDto> chooseBlessing(@Valid @RequestBody AscensionTowerBlessingRequest request,
                                                              Authentication authentication) {
        Long ownerId = SecurityPrincipalUtils.resolveOwnerUserId(authentication, request.getUserId());
        request.setUserId(ownerId);
        return ApiResponse.<AscensionTowerStateDto>builder()
                .success(true)
                .message("Chon Phuoc Lanh va len tang thanh cong")
                .data(ascensionTowerService.chooseBlessingAndAdvance(ownerId, request))
                .build();
    }

    @ExceptionHandler(SecurityException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ApiResponse<Void> handleForbidden(SecurityException ex) {
        return ApiResponse.<Void>builder().success(false).message(ex.getMessage()).data(null).build();
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getDefaultMessage())
                .filter(m -> m != null && !m.isBlank())
                .findFirst()
                .orElse("Du lieu Thap Vo Tan khong hop le");
        return ApiResponse.<Void>builder().success(false).message(msg).data(null).build();
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleUnreadable(HttpMessageNotReadableException ex) {
        return ApiResponse.<Void>builder().success(false).message("Thieu du lieu yeu cau hop le").data(null).build();
    }

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleBadRequest(RuntimeException ex) {
        return ApiResponse.<Void>builder().success(false).message(ex.getMessage()).data(null).build();
    }
}
