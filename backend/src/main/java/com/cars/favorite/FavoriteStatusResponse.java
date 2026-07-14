package com.cars.favorite;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class FavoriteStatusResponse {
    private boolean favorited;
}
