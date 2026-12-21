package com.acme.cars.service;

import com.acme.cars.model.Usuario;
import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Date;

@Service
public class TokenService {
    @Value("${security.jwt.secret}")
    private String secret;
    public String generateToken(Usuario usuario) {
        Algorithm algorithm = Algorithm.HMAC512(secret);
        return JWT.create()
                .withIssuer("ACME.COM")
                .withSubject(usuario.getId().toString())
                .withExpiresAt(new Date(System.currentTimeMillis() + 1000 * 60 * 60 * 24 * 7))
                .withIssuedAt(LocalDateTime.now().toInstant(ZoneOffset.UTC))
                .withClaim("email", usuario.getEmail())
                .sign(algorithm);
    }
    public DecodedJWT isValid(String token) {
        DecodedJWT decodedJWT;
        String valid = startsWithBearer(token);
        Algorithm algorithm = Algorithm.HMAC512(secret);
        JWTVerifier verifier = JWT.require(algorithm)
                .withIssuer("ACME.COM")
                .build();
        decodedJWT = verifier.verify(valid);
        return decodedJWT;
    }
    public String getUsuario(DecodedJWT decodedJWT) {
        return decodedJWT.getSubject();
    }
    private String startsWithBearer(String token){
        if(!token.startsWith("Bearer")){
            throw new IllegalArgumentException("Invalid Token") ;
        }
        return token.replace("Bearer", "").trim();
    }
}
