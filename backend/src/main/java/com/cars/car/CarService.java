package com.cars.car;

import com.cars.common.SlugService;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaService;
import com.cars.media.MediaType;
import com.cars.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class CarService {

    private final CarRepository carRepository;
    private final DealerRepository dealerRepository;
    private final CarMediaRepository carMediaRepository;
    private final MediaService mediaService;
    private final SlugService slugService;
    private final NotificationService notificationService;

    public Page<CarResponse> getCars(
            String make, String model, Integer yearMin, Integer yearMax,
            BigDecimal priceMin, BigDecimal priceMax, Integer mileageMax,
            FuelType fuelType, Transmission transmission, CarCondition condition,
            String bodyType, String location, Pageable pageable
    ) {
        Specification<Car> spec = CarSpecification.filter(
                make, model, yearMin, yearMax, priceMin, priceMax, mileageMax,
                fuelType, transmission, condition, bodyType, location, CarStatus.ACTIVE
        );
        return carRepository.findAll(spec, pageable).map(CarResponse::from);
    }

    @Transactional
    public CarResponse getCarBySlug(String slug) {
        Car car = carRepository.findBySlug(slug)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + slug));
        carRepository.incrementViewCount(car.getId());
        return CarResponse.from(car);
    }

    @Transactional
    public CarResponse getCarById(Long id) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));
        carRepository.incrementViewCount(id);
        return CarResponse.from(car);
    }

    @Transactional
    public CarResponse createCarForDealer(CreateCarRequest request, Long dealerId) {
        Dealer dealer = dealerRepository.findById(dealerId)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Dealer not found: " + dealerId));
        return saveNewCar(request, dealer);
    }

    @Transactional
    public CarResponse createCar(CreateCarRequest request, Long userId) {
        Dealer dealer = dealerRepository.findByUserId(userId)
                .orElseThrow(() -> new AccessDeniedException("User is not a dealer"));
        return saveNewCar(request, dealer);
    }

    private CarResponse saveNewCar(CreateCarRequest request, Dealer dealer) {
        Car car = Car.builder()
                .make(request.getMake())
                .model(request.getModel())
                .year(request.getYear())
                .price(request.getPrice())
                .mileage(request.getMileage())
                .color(request.getColor())
                .fuelType(request.getFuelType())
                .transmission(request.getTransmission())
                .condition(request.getCondition())
                .bodyType(request.getBodyType())
                .engineSize(request.getEngineSize())
                .horsepower(request.getHorsepower())
                .doors(request.getDoors())
                .seats(request.getSeats())
                .description(request.getDescription())
                .vin(request.getVin())
                .location(request.getLocation())
                .country(request.getCountry())
                .isOfficial(Boolean.TRUE.equals(request.getIsOfficial()))
                .hasShowroom(Boolean.TRUE.equals(request.getHasShowroom()))
                .vinVerified(Boolean.TRUE.equals(request.getVinVerified()))
                .availableByOrder(Boolean.TRUE.equals(request.getAvailableByOrder()))
                .creditAvailable(Boolean.TRUE.equals(request.getCreditAvailable()))
                .creditRate(request.getCreditRate())
                .barterPossible(Boolean.TRUE.equals(request.getBarterPossible()))
                .dealer(dealer)
                .status(CarStatus.PENDING_REVIEW)
                .build();

        // Save first to get the ID, then generate the slug with it
        car = carRepository.save(car);
        car.setSlug(slugService.generateCarSlug(car.getMake(), car.getModel(), car.getYear(), car.getId()));
        car = carRepository.save(car);
        attachMedia(car, request.getImageUrls(), request.getVideoUrl());
        notificationService.listingSubmittedForReview(car);
        return CarResponse.from(car);
    }

    @Transactional
    public CarResponse updateCarAsAdmin(Long id, CreateCarRequest request) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));
        return applyCarUpdate(car, request);
    }

    @Transactional
    public CarResponse updateCar(Long id, CreateCarRequest request, Long userId) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));

        if (!car.getDealer().getUser().getId().equals(userId)) {
            throw new AccessDeniedException("You don't own this listing");
        }

        return applyCarUpdate(car, request);
    }

    private CarResponse applyCarUpdate(Car car, CreateCarRequest request) {
        CarStatus previousStatus = car.getStatus();

        car.setMake(request.getMake());
        car.setModel(request.getModel());
        car.setYear(request.getYear());
        car.setPrice(request.getPrice());
        car.setMileage(request.getMileage());
        car.setColor(request.getColor());
        car.setFuelType(request.getFuelType());
        car.setTransmission(request.getTransmission());
        car.setCondition(request.getCondition());
        car.setBodyType(request.getBodyType());
        car.setEngineSize(request.getEngineSize());
        car.setHorsepower(request.getHorsepower());
        car.setDoors(request.getDoors());
        car.setSeats(request.getSeats());
        car.setDescription(request.getDescription());
        car.setVin(request.getVin());
        car.setLocation(request.getLocation());
        car.setCountry(request.getCountry());
        car.setIsOfficial(Boolean.TRUE.equals(request.getIsOfficial()));
        car.setHasShowroom(Boolean.TRUE.equals(request.getHasShowroom()));
        car.setVinVerified(Boolean.TRUE.equals(request.getVinVerified()));
        car.setAvailableByOrder(Boolean.TRUE.equals(request.getAvailableByOrder()));
        car.setCreditAvailable(Boolean.TRUE.equals(request.getCreditAvailable()));
        car.setCreditRate(request.getCreditRate());
        car.setBarterPossible(Boolean.TRUE.equals(request.getBarterPossible()));
        // Reset to pending review when listing content changes
        car.setStatus(CarStatus.PENDING_REVIEW);

        car = carRepository.save(car);
        replaceMedia(car, request.getImageUrls(), request.getVideoUrl());
        if (previousStatus != CarStatus.PENDING_REVIEW) {
            notificationService.listingSubmittedForReview(car);
        }
        return CarResponse.from(car);
    }

    @Transactional
    public void deleteCarAsAdmin(Long id) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));
        carRepository.delete(car);
    }

    @Transactional
    public void deleteCar(Long id, Long userId, boolean isAdmin) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));

        if (!isAdmin && !car.getDealer().getUser().getId().equals(userId)) {
            throw new AccessDeniedException("You don't own this listing");
        }

        carRepository.delete(car);
    }

    @Transactional
    public CarResponse updateStatus(Long id, CarStatus status) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));
        car.setStatus(status);
        return CarResponse.from(carRepository.save(car));
    }

    @Transactional
    public CarResponse markAsSold(Long id, Long userId) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Car not found: " + id));

        if (!car.getDealer().getUser().getId().equals(userId)) {
            throw new AccessDeniedException("You don't own this listing");
        }

        car.setStatus(CarStatus.SOLD);
        return CarResponse.from(carRepository.save(car));
    }

    public Page<CarResponse> getDealerCars(Long dealerId, CarStatus status, Pageable pageable) {
        if (status != null) {
            return carRepository.findByDealerIdAndStatus(dealerId, status, pageable).map(CarResponse::from);
        }
        return carRepository.findByDealerId(dealerId, pageable).map(CarResponse::from);
    }

    private void attachMedia(Car car, java.util.List<String> imageUrls, String videoUrl) {
        if (imageUrls != null && !imageUrls.isEmpty()) {
            for (int i = 0; i < imageUrls.size(); i++) {
                String url = imageUrls.get(i);
                CarMedia media = CarMedia.builder()
                        .url(url)
                        .s3Key(mediaService.extractS3Key(url))
                        .mediaType(MediaType.IMAGE)
                        .isPrimary(i == 0)
                        .displayOrder(i)
                        .car(car)
                        .build();
                carMediaRepository.save(media);
            }
        }
        if (videoUrl != null && !videoUrl.isBlank()) {
            CarMedia video = CarMedia.builder()
                    .url(videoUrl)
                    .s3Key(mediaService.extractS3Key(videoUrl))
                    .mediaType(MediaType.VIDEO)
                    .isPrimary(false)
                    .displayOrder(imageUrls != null ? imageUrls.size() : 0)
                    .car(car)
                    .build();
            carMediaRepository.save(video);
        }
    }

    private void replaceMedia(Car car, java.util.List<String> imageUrls, String videoUrl) {
        if (imageUrls == null && (videoUrl == null || videoUrl.isBlank())) {
            return;
        }
        carMediaRepository.deleteByCarId(car.getId());
        attachMedia(car, imageUrls, videoUrl);
    }
}
