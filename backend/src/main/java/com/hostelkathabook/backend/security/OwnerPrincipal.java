package com.hostelkathabook.backend.security;

import com.hostelkathabook.backend.domain.Owner;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public record OwnerPrincipal(Long ownerId, String email, String passwordHash, boolean enabled) implements UserDetails {
    public static OwnerPrincipal from(Owner owner) {
        return new OwnerPrincipal(owner.getOwnerId(), owner.getEmail(), owner.getPasswordHash(),
                owner.getStatus() == com.hostelkathabook.backend.domain.OwnerStatus.ACTIVE);
    }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_OWNER"));
    }
    @Override public String getPassword() { return passwordHash == null ? "" : passwordHash; }
    @Override public String getUsername() { return email; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return enabled; }
}
