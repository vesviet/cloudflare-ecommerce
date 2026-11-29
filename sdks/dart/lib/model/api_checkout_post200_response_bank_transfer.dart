//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ApiCheckoutPost200ResponseBankTransfer {
  /// Returns a new [ApiCheckoutPost200ResponseBankTransfer] instance.
  ApiCheckoutPost200ResponseBankTransfer({
    required this.amount,
    required this.currency,
    required this.reference,
  });

  num amount;

  String currency;

  String reference;

  @override
  bool operator ==(Object other) => identical(this, other) || other is ApiCheckoutPost200ResponseBankTransfer &&
    other.amount == amount &&
    other.currency == currency &&
    other.reference == reference;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (amount.hashCode) +
    (currency.hashCode) +
    (reference.hashCode);

  @override
  String toString() => 'ApiCheckoutPost200ResponseBankTransfer[amount=$amount, currency=$currency, reference=$reference]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'amount'] = this.amount;
      json[r'currency'] = this.currency;
      json[r'reference'] = this.reference;
    return json;
  }

  /// Returns a new [ApiCheckoutPost200ResponseBankTransfer] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ApiCheckoutPost200ResponseBankTransfer? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'amount'), 'Required key "ApiCheckoutPost200ResponseBankTransfer[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ApiCheckoutPost200ResponseBankTransfer[amount]" has a null value in JSON.');
        assert(json.containsKey(r'currency'), 'Required key "ApiCheckoutPost200ResponseBankTransfer[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "ApiCheckoutPost200ResponseBankTransfer[currency]" has a null value in JSON.');
        assert(json.containsKey(r'reference'), 'Required key "ApiCheckoutPost200ResponseBankTransfer[reference]" is missing from JSON.');
        assert(json[r'reference'] != null, 'Required key "ApiCheckoutPost200ResponseBankTransfer[reference]" has a null value in JSON.');
        return true;
      }());

      return ApiCheckoutPost200ResponseBankTransfer(
        amount: num.parse('${json[r'amount']}'),
        currency: mapValueOfType<String>(json, r'currency')!,
        reference: mapValueOfType<String>(json, r'reference')!,
      );
    }
    return null;
  }

  static List<ApiCheckoutPost200ResponseBankTransfer> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <ApiCheckoutPost200ResponseBankTransfer>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ApiCheckoutPost200ResponseBankTransfer.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ApiCheckoutPost200ResponseBankTransfer> mapFromJson(dynamic json) {
    final map = <String, ApiCheckoutPost200ResponseBankTransfer>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ApiCheckoutPost200ResponseBankTransfer.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ApiCheckoutPost200ResponseBankTransfer-objects as value to a dart map
  static Map<String, List<ApiCheckoutPost200ResponseBankTransfer>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<ApiCheckoutPost200ResponseBankTransfer>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ApiCheckoutPost200ResponseBankTransfer.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'amount',
    'currency',
    'reference',
  };
}

