package com.cars.notification;

import java.util.List;
import java.util.Map;

public interface MobilePushGateway {

    record Target(String token) {}
    record Result(boolean delivered, boolean invalidToken) {}

    List<Result> send(
            List<Target> targets,
            String title,
            String body,
            Map<String, String> data);
}

