//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ApiCheckoutShippingEstimateGet200Response {
  /// Returns a new [ApiCheckoutShippingEstimateGet200Response] instance.
  ApiCheckoutShippingEstimateGet200Response({
    required this.success,
    required this.shippingFeeCents,
    required this.shippingFeeDisplay,
    required this.zone,
  });

  bool success;

  num shippingFeeCents;

  String shippingFeeDisplay;

  String zone;

  @override
  bool operator ==(Object other) => identical(this, other) || other is ApiCheckoutShippingEstimateGet200Response &&
    other.success == success &&
    other.shippingFeeCents == shippingFeeCents &&
    other.shippingFeeDisplay == shippingFeeDisplay &&
    other.zone == zone;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (success.hashCode) +
    (shippingFeeCents.hashCode) +
    (shippingFeeDisplay.hashCode) +
    (zone.hashCode);

  @override
  String toString() => 'ApiCheckoutShippingEstimateGet200Response[success=$success, shippingFeeCents=$shippingFeeCents, shippingFeeDisplay=$shippingFeeDisplay, zone=$zone]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'success'] = this.success;
      json[r'shipping_fee_cents'] = this.shippingFeeCents;
      json[r'shipping_fee_display'] = this.shippingFeeDisplay;
      json[r'zone'] = this.zone;
    return json;
  }

  /// Returns a new [ApiCheckoutShippingEstimateGet200Response] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ApiCheckoutShippingEstimateGet200Response? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'success'), 'Required key "ApiCheckoutShippingEstimateGet200Response[success]" is missing from JSON.');
        assert(json[r'success'] != null, 'Required key "ApiCheckoutShippingEstimateGet200Response[success]" has a null value in JSON.');
        assert(json.containsKey(r'shipping_fee_cents'), 'Required key "ApiCheckoutShippingEstimateGet200Response[shipping_fee_cents]" is missing from JSON.');
        assert(json[r'shipping_fee_cents'] != null, 'Required key "ApiCheckoutShippingEstimateGet200Response[shipping_fee_cents]" has a null value in JSON.');
        assert(json.containsKey(r'shipping_fee_display'), 'Required key "ApiCheckoutShippingEstimateGet200Response[shipping_fee_display]" is missing from JSON.');
        assert(json[r'shipping_fee_display'] != null, 'Required key "ApiCheckoutShippingEstimateGet200Response[shipping_fee_display]" has a null value in JSON.');
        assert(json.containsKey(r'zone'), 'Required key "ApiCheckoutShippingEstimateGet200Response[zone]" is missing from JSON.');
        assert(json[r'zone'] != null, 'Required key "ApiCheckoutShippingEstimateGet200Response[zone]" has a null value in JSON.');
        return true;
      }());

      return ApiCheckoutShippingEstimateGet200Response(
        success: mapValueOfType<bool>(json, r'success')!,
        shippingFeeCents: num.parse('${json[r'shipping_fee_cents']}'),
        shippingFeeDisplay: mapValueOfType<String>(json, r'shipping_fee_display')!,
        zone: mapValueOfType<String>(json, r'zone')!,
      );
    }
    return null;
  }

  static List<ApiCheckoutShippingEstimateGet200Response> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <ApiCheckoutShippingEstimateGet200Response>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ApiCheckoutShippingEstimateGet200Response.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ApiCheckoutShippingEstimateGet200Response> mapFromJson(dynamic json) {
    final map = <String, ApiCheckoutShippingEstimateGet200Response>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ApiCheckoutShippingEstimateGet200Response.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ApiCheckoutShippingEstimateGet200Response-objects as value to a dart map
  static Map<String, List<ApiCheckoutShippingEstimateGet200Response>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<ApiCheckoutShippingEstimateGet200Response>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ApiCheckoutShippingEstimateGet200Response.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'success',
    'shipping_fee_cents',
    'shipping_fee_display',
    'zone',
  };
}

