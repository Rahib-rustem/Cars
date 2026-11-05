package com.cars.dealer.team;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryService;
import com.cars.testsupport.DealerFixture;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Phase 4 — dealer team: invitations, the permission matrix, removal. Real PostgreSQL. */
@SpringBootTest
@AutoConfigureMockMvc
class TeamHttpIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private InquiryService inquiryService;

    private DealerFixture fx;

    @BeforeEach
    void setUp() {
        fx = new DealerFixture(userRepository, dealerRepository, carRepository, jdbc, jwtUtil);
    }

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM dealer_invitations WHERE phone LIKE '+99477%'");
        fx.cleanUp();
    }

    private MvcResult call(MockHttpServletRequestBuilder req, User as, String json) throws Exception {
        req = req.with(csrf()).cookie(fx.session(userRepository.findById(as.getId()).orElseThrow()));
        if (json != null) {
            req = req.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        return mockMvc.perform(req).andReturn();
    }

    private JsonNode ok(MockHttpServletRequestBuilder req, User as, String json) throws Exception {
        MvcResult r = call(req, as, json);
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        return objectMapper.readTree(r.getResponse().getContentAsString());
    }

    private int status(MockHttpServletRequestBuilder req, User as, String json) throws Exception {
        return call(req, as, json).getResponse().getStatus();
    }

    private static String code(MvcResult r) throws Exception {
        return new ObjectMapper().readTree(r.getResponse().getContentAsString()).path("code").asText();
    }

    private static String freshPhone() {
        return "+99477" + (1000000 + ThreadLocalRandom.current().nextInt(9000000));
    }

    /** Invite → the person (already a user) accepts → member of {@code dealer} with {@code role}. */
    private User join(Dealer dealer, String role, String label) throws Exception {
        User person = fx.user(Role.BUYER, label);
        JsonNode inv = ok(post("/api/dashboard/team/invitations"), dealer.getUser(),
                "{\"phone\":\"" + person.getPhone() + "\",\"role\":\"" + role + "\"}");
        ok(post("/api/team/invitations/" + inv.get("id").asLong() + "/accept"), person, null);
        return userRepository.findById(person.getId()).orElseThrow();
    }

    @Test
    void invite_accept_memberActsForTheSalon() throws Exception {
        Dealer dealer = fx.dealer("Team");
        User person = fx.user(Role.BUYER, "manager");
        String local = "0" + person.getPhone().substring(4);

        JsonNode inv = ok(post("/api/dashboard/team/invitations"), dealer.getUser(),
                "{\"phone\":\"" + local + "\",\"role\":\"MANAGER\"}");
        assertEquals(person.getPhone(), inv.get("phone").asText(), "any AZ spelling → +994…");
        assertTrue(inv.get("smsSent").asBoolean());
        Long notices = jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND category = 'TEAM_INVITATION'", Long.class, person.getId());
        assertEquals(1L, notices, "an existing account also gets an in-app notice");

        JsonNode mine = ok(get("/api/team/invitations"), person, null);
        assertEquals(dealer.getCompanyName(), mine.at("/0/salonName").asText());
        ok(post("/api/team/invitations/" + inv.get("id").asLong() + "/accept"), person, null);

        User member = userRepository.findById(person.getId()).orElseThrow();
        assertEquals(Role.DEALER, member.getRole());
        JsonNode team = ok(get("/api/dashboard/team"), member, null);
        assertEquals("MANAGER", team.get("myRole").asText());
        assertEquals(2, team.get("members").size());
        assertEquals("OWNER", team.at("/members/0/role").asText());
        ok(get("/api/dashboard/stats"), member, null);
        assertEquals(dealer.getId(), dealerRepository.findByUserId(member.getId()).orElseThrow().getId());
    }

    @Test
    void permissionMatrix_staffWorks_butDoesNotManage() throws Exception {
        Dealer dealer = fx.dealer("Matrix");
        User staff = join(dealer, "STAFF", "staff");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        User buyer = fx.user(Role.BUYER, "mbuyer");
        Inquiry inquiry = inquiryService.postAsBuyer(car.getId(), "Satılır?", buyer);

        ok(post("/api/inquiries/" + inquiry.getId() + "/messages"), staff, "{\"message\":\"Bəli\"}");
        ok(patch("/api/dashboard/inquiries/" + inquiry.getId()), staff, "{\"dealerStatus\":\"NEGOTIATING\"}");
        ok(get("/api/dashboard/listings/" + car.getId() + "/stats"), staff, null);

        MvcResult del = call(delete("/api/cars/" + car.getId()), staff, null);
        assertEquals(403, del.getResponse().getStatus());
        assertEquals("dealer.permission_denied", code(del));
        assertEquals(403, status(post("/api/dashboard/listings/bulk"), staff, "{\"action\":\"MARK_SOLD\",\"ids\":[" + car.getId() + "]}"));
        assertEquals(403, status(post("/api/dashboard/reply-templates"), staff, "{\"title\":\"a\",\"body\":\"b\"}"));
        assertEquals(403, status(post("/api/dealers/me/salon/activate"), staff, null), "salon profile is a manager's job");
        assertEquals(403, status(post("/api/dashboard/team/invitations"), staff, "{\"phone\":\"" + freshPhone() + "\",\"role\":\"STAFF\"}"));
        assertTrue(carRepository.findById(car.getId()).isPresent());
    }

    @Test
    void permissionMatrix_managerManagesStaff_ownerManagesManagers() throws Exception {
        Dealer dealer = fx.dealer("Mgr");
        User manager = join(dealer, "MANAGER", "mgr");
        User staff = join(dealer, "STAFF", "stf");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);

        assertEquals(204, status(delete("/api/cars/" + car.getId()), manager, null));
        ok(post("/api/dashboard/team/invitations"), manager, "{\"phone\":\"" + freshPhone() + "\",\"role\":\"STAFF\"}");
        assertEquals(403, status(post("/api/dashboard/team/invitations"), manager, "{\"phone\":\"" + freshPhone() + "\",\"role\":\"MANAGER\"}"));
        assertEquals(403, status(patch("/api/dashboard/team/members/" + staff.getId()), manager, "{\"role\":\"MANAGER\"}"));
        assertEquals(403, status(post("/api/dealers/me/salon/deactivate"), manager, null), "only the owner takes the salon offline");

        ok(patch("/api/dashboard/team/members/" + staff.getId()), dealer.getUser(), "{\"role\":\"MANAGER\"}");
        assertEquals("MANAGER", jdbc.queryForObject("SELECT role FROM dealer_operators WHERE user_id = ? AND status = 'ACTIVE'", String.class, staff.getId()));
        assertEquals(403, status(delete("/api/dashboard/team/members/" + staff.getId()), manager, null), "a manager cannot remove a manager");
    }

    @Test
    void removal_takesAccessAwayAtOnce_listingsStayWithTheSalon() throws Exception {
        Dealer dealer = fx.dealer("Remove");
        User staff = join(dealer, "STAFF", "leaver");
        com.cars.car.CreateCarRequest r = new com.cars.car.CreateCarRequest();
        r.setMake("Kia"); r.setModel("Rio"); r.setYear(2020); r.setPrice(java.math.BigDecimal.valueOf(9000));
        r.setMileage(12345); r.setColor("Ağ"); r.setFuelType(com.cars.car.FuelType.GASOLINE);
        r.setTransmission(com.cars.car.Transmission.MANUAL); r.setCondition(com.cars.car.CarCondition.USED);
        r.setLocation("Bakı"); r.setContactName("x"); r.setContactPhone(dealer.getPhone());
        com.cars.car.CarResponse created = applicationCarService().createCar(r, staff.getId());
        assertEquals(dealer.getId(), created.getDealerId(), "a member's listing belongs to the salon");
        assertEquals(staff.getId(), jdbc.queryForObject("SELECT created_by_user_id FROM cars WHERE id = ?", Long.class, created.getId()));
        JsonNode list = ok(get("/api/dashboard/listings"), dealer.getUser(), null);
        assertFalse(list.at("/content/0/createdByName").isMissingNode(), "with a team, the creator is named");

        assertEquals(204, status(delete("/api/dashboard/team/members/" + staff.getId()), dealer.getUser(), null));

        assertEquals(403, status(get("/api/dashboard/stats"), staff, null), "no salon access on the next request");
        assertEquals(Role.BUYER, userRepository.findById(staff.getId()).orElseThrow().getRole());
        assertEquals(dealer.getId(), jdbc.queryForObject("SELECT dealer_id FROM cars WHERE id = ?", Long.class, created.getId()));
    }

    @Autowired private com.cars.car.CarService carService;

    private com.cars.car.CarService applicationCarService() {
        return carService;
    }

    @Test
    void edgeCases() throws Exception {
        Dealer dealer = fx.dealer("Edges");
        Dealer other = fx.dealer("OtherSalon");
        MvcResult self = call(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + dealer.getUser().getPhone() + "\",\"role\":\"STAFF\"}");
        assertEquals("team.cannot_invite_self", code(self));
        User member = join(dealer, "STAFF", "dup");
        MvcResult again = call(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + member.getPhone() + "\",\"role\":\"STAFF\"}");
        assertEquals(409, again.getResponse().getStatus());
        assertEquals("team.already_member", code(again));

        String phone = freshPhone();
        ok(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + phone + "\",\"role\":\"STAFF\"}");
        ok(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + phone + "\",\"role\":\"MANAGER\"}");
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM dealer_invitations WHERE phone = ? AND status = 'PENDING'", Integer.class, phone),
                "a new invitation replaces the open one");

        for (int i = 0; i < 8; i++) {
            ok(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + freshPhone() + "\",\"role\":\"STAFF\"}");
        }
        MvcResult full = call(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + freshPhone() + "\",\"role\":\"STAFF\"}");
        assertEquals(409, full.getResponse().getStatus(), "1 member + 9 open invitations = 10");
        assertEquals("team.limit_reached", code(full));

        User otherOwner = other.getUser();
        JsonNode toOwner = ok(post("/api/dashboard/team/invitations"), fx.dealer("Third").getUser(),
                "{\"phone\":\"" + otherOwner.getPhone() + "\",\"role\":\"STAFF\"}");
        MvcResult busy = call(post("/api/team/invitations/" + toOwner.get("id").asLong() + "/accept"), otherOwner, null);
        assertEquals(409, busy.getResponse().getStatus());
        assertEquals("team.already_in_other_salon", code(busy));

        User late = fx.user(Role.BUYER, "late");
        JsonNode expiring = ok(post("/api/dashboard/team/invitations"), other.getUser(), "{\"phone\":\"" + late.getPhone() + "\",\"role\":\"STAFF\"}");
        jdbc.update("UPDATE dealer_invitations SET expires_at = now() - interval '1 minute' WHERE id = ?", expiring.get("id").asLong());
        assertEquals(404, status(post("/api/team/invitations/" + expiring.get("id").asLong() + "/accept"), late, null), "7 days are over");

        assertEquals(400, status(delete("/api/dashboard/team/members/" + dealer.getUser().getId()), dealer.getUser(), null), "the owner cannot leave");
        assertEquals(204, status(delete("/api/dashboard/team/members/" + member.getId()), member, null), "a member may leave");
    }

    @Test
    void salonSeesWhoAnswered_buyerDoesNot_andMembersGetTheSalonInbox() throws Exception {
        Dealer dealer = fx.dealer("Reply");
        User staff = join(dealer, "STAFF", "replier");
        jdbc.update("UPDATE users SET first_name = 'Rauf', last_name = 'Satıcı' WHERE id = ?", staff.getId());
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        User buyer = fx.user(Role.BUYER, "asker");
        Inquiry inquiry = inquiryService.postAsBuyer(car.getId(), "Qiymət?", buyer);
        ok(post("/api/inquiries/" + inquiry.getId() + "/messages"), staff, "{\"message\":\"30 min\"}");

        JsonNode ownerView = ok(get("/api/inquiries/" + inquiry.getId()), dealer.getUser(), null);
        assertEquals("Rauf Satıcı", ownerView.at("/messages/1/sentByName").asText());
        String buyerView = call(get("/api/inquiries/" + inquiry.getId()), buyer, null).getResponse().getContentAsString();
        assertFalse(buyerView.contains("sentByName"), buyerView);

        JsonNode inbox = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/inquiries")
                .header("Authorization", fx.bearer(userRepository.findById(staff.getId()).orElseThrow())))
                .andReturn().getResponse().getContentAsString());
        assertEquals(inquiry.getId(), inbox.at("/items/0/id").asLong(), "the member's mobile inbox has the salon's inquiries");
    }

    @Test
    void mobile_acceptAndTeam() throws Exception {
        Dealer dealer = fx.dealer("MobTeam");
        User person = fx.user(Role.BUYER, "mobjoin");
        JsonNode inv = ok(post("/api/dashboard/team/invitations"), dealer.getUser(), "{\"phone\":\"" + person.getPhone() + "\",\"role\":\"STAFF\"}");
        MvcResult accepted = mockMvc.perform(post("/api/mobile/v1/team/invitations/" + inv.get("id").asLong() + "/accept")
                .header("Authorization", fx.bearer(person))).andReturn();
        assertEquals(200, accepted.getResponse().getStatus(), accepted.getResponse().getContentAsString());
        JsonNode team = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/dashboard/team")
                .header("Authorization", fx.bearer(userRepository.findById(person.getId()).orElseThrow())))
                .andReturn().getResponse().getContentAsString());
        assertEquals("STAFF", team.get("myRole").asText());
    }
}
