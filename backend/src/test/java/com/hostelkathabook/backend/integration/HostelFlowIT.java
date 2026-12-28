package com.hostelkathabook.backend.integration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.time.LocalDate;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Hostel, room, bed, hosteller, admission, bill and payment through the real API. */
class HostelFlowIT extends IntegrationTestBase {
    private final LocalDate today = LocalDate.now();
    private String token;
    private String hostel;
    private long roomId;
    private long bedId;

    @BeforeEach
    void createHostelRoomAndBed() throws Exception {
        token = signup(uniqueEmail());
        hostel = "/hostels/" + create("/hostels", token, """
                {"hostelName":"Test Hostel","location":"Test City","monthlyFoodExpense":0,"status":"ACTIVE"}
                """, "hostelId");
        roomId = create(hostel + "/rooms", token, roomJson(), "roomId");
        bedId = create(hostel + "/rooms/" + roomId + "/beds", token, """
                {"bedNumber":"A","status":"AVAILABLE"}
                """, "bedId");
    }

    private String roomJson() {
        return """
                {"floorNumber":1,"floorName":"First","roomNumber":"101","roomType":"DOUBLE",
                 "monthlyRoomExpense":0,"status":"ACTIVE"}
                """;
    }

    private String hostellerJson(String phone) {
        return """
                {"fullName":"Test Student","phone":"%s","status":"ACTIVE"}
                """.formatted(phone);
    }

    private String admissionJson(long hostellerId) {
        return """
                {"hostellerId":%d,"bedId":%d,"joiningDate":"%s","monthlyFee":6000,"advanceAmount":0}
                """.formatted(hostellerId, bedId, today);
    }

    private long newHosteller() throws Exception {
        return create("/hostellers", token, hostellerJson(uniquePhone()), "hostellerId");
    }

    private String paymentJson(int amount) {
        return """
                {"amount":%d,"paymentDate":"%s","paymentMethod":"UPI"}
                """.formatted(amount, today);
    }

    @Test
    void hosteller_isSaved_andDuplicatePhoneIsRejected() throws Exception {
        String phone = uniquePhone();
        long id = create("/hostellers", token, hostellerJson(phone), "hostellerId");

        send(HttpMethod.GET, "/hostellers/" + id, token, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.phone").value(phone));
        send(HttpMethod.POST, "/hostellers", token, hostellerJson(phone))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("HOSTELLER_PHONE_EXISTS"));
    }

    @Test
    void duplicateRoomNumber_returns409() throws Exception {
        send(HttpMethod.POST, hostel + "/rooms", token, roomJson())
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ROOM_NUMBER_EXISTS"));
    }

    @Test
    void sameBed_cannotBeGivenToTwoHostellers() throws Exception {
        create(hostel + "/admissions", token, admissionJson(newHosteller()), "admissionId");

        send(HttpMethod.POST, hostel + "/admissions", token, admissionJson(newHosteller()))
                .andExpect(status().isConflict());
    }

    @Test
    void bill_isPaidInTwoParts_andCannotBeOverpaid() throws Exception {
        String billing = hostel + "/admissions/"
                + create(hostel + "/admissions", token, admissionJson(newHosteller()), "admissionId")
                + "/billing-cycles";
        String payments = billing + "/" + create(billing, token, """
                {"billingPeriod":"%s","dueDate":"%s"}
                """.formatted(today.withDayOfMonth(1), today.plusDays(5)), "billingCycleId") + "/payments";

        create(payments, token, paymentJson(2000), "paymentId");
        send(HttpMethod.GET, billing, token, null)
                .andExpect(jsonPath("$[0].balance").value(4000.0))
                .andExpect(jsonPath("$[0].status").value("PARTIALLY_PAID"));
        send(HttpMethod.POST, payments, token, paymentJson(5000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PAYMENT_EXCEEDS_BALANCE"));
        create(payments, token, paymentJson(4000), "paymentId");
        send(HttpMethod.GET, billing, token, null).andExpect(jsonPath("$[0].status").value("PAID"));
        send(HttpMethod.GET, payments, token, null).andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void anotherOwner_cannotSeeOrChangeMyData() throws Exception {
        String other = signup(uniqueEmail());
        long hosteller = newHosteller();

        send(HttpMethod.GET, hostel, other, null).andExpect(status().isNotFound());
        send(HttpMethod.DELETE, hostel + "/rooms/" + roomId, other, null).andExpect(status().isNotFound());
        send(HttpMethod.GET, "/hostellers/" + hosteller, other, null).andExpect(status().isNotFound());
        send(HttpMethod.GET, "/hostellers", other, null).andExpect(jsonPath("$.length()").value(0));
    }
}