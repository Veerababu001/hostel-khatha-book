package com.hostelkathabook.backend.unit;

import com.hostelkathabook.backend.api.HostelController;
import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostelService;
import com.hostelkathabook.backend.application.OccupancyService;
import com.hostelkathabook.backend.common.ApiExceptionHandler;
import com.hostelkathabook.backend.domain.HostelStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class HostelControllerTest {

    private MockMvc mockMvc;

    @Mock
    private HostelService hostelService;

    @Mock
    private OccupancyService occupancyService;

    @InjectMocks
    private HostelController hostelController;

    @BeforeEach
    void setUp() {
        // Tells Spring how to handle @AuthenticationPrincipal Jwt jwt in standalone testing
        HandlerMethodArgumentResolver jwtArgumentResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return Jwt.class.isAssignableFrom(parameter.getParameterType());
            }

            @Override
            public Object resolveArgument(MethodParameter parameter,
                                          ModelAndViewContainer mavContainer,
                                          NativeWebRequest webRequest,
                                          WebDataBinderFactory binderFactory) {
                String authHeader = webRequest.getHeader("Authorization");
                if (authHeader != null && authHeader.startsWith("Bearer ")) {
                    return Jwt.withTokenValue("mock-token")
                            .header("alg", "none")
                            .subject("1")
                            .build();
                }
                return null;
            }
        };

        mockMvc = MockMvcBuilders.standaloneSetup(hostelController)
                .setCustomArgumentResolvers(jwtArgumentResolver)
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("GET /api/v1/hostels without token should return 401 Unauthorized")
    void listHostels_WithoutJwt_ReturnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/hostels"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/v1/hostels with valid Bearer token should return 200 OK")
    void listHostels_WithValidJwt_ReturnsOk() throws Exception {
        when(hostelService.list(1L)).thenReturn(List.of(
                new Responses.HostelView(10L, "Sunshine Hostel", "Downtown", null, "City", null,
                        null, null, null, null, null, BigDecimal.valueOf(5000), HostelStatus.ACTIVE, "courtyard")
        ));

        mockMvc.perform(get("/api/v1/hostels")
                        .header("Authorization", "Bearer mock-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hostelName").value("Sunshine Hostel"));
    }

    @Test
    @DisplayName("POST /api/v1/hostels with invalid empty body should return 400 Bad Request")
    void createHostel_WithInvalidBody_ReturnsBadRequest() throws Exception {
        // With Bearer token (so auth passes), but empty JSON body (fails @Valid validation)
        mockMvc.perform(post("/api/v1/hostels")
                        .header("Authorization", "Bearer mock-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }
}
