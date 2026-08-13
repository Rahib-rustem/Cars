package com.cars.notification;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(
        name = "app.push.firebase.enabled",
        havingValue = "false",
        matchIfMissing = true)
public class NoopMobilePushGateway implements MobilePushGateway {
    @Override
    public List<Result> send(List<Target> targets, String title, String body, Map<String, String> data) {
        return targets.stream().map(ignored -> new Result(false, false)).toList();
    }
}
