//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ApiCheckoutPost200Response {
  /// Returns a new [ApiCheckoutPost200Response] instance.
  ApiCheckoutPost200Response({
    required this.success,
    required this.orderId,
    this.paymentMethod,
    this.orderStatus,
    this.checkoutUrl,
    this.orderToken,
    this.bankTransfer,
  });

  bool success;

  String orderId;

  ApiCheckoutPost200ResponsePaymentMethodEnum? paymentMethod;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? orderStatus;

  String? checkoutUrl;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? orderToken;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  ApiCheckoutPost200ResponseBankTransfer? bankTransfer;

  @override
  bool operator ==(Object other) => identical(this, other) || other is ApiCheckoutPost200Response &&
    other.success == success &&
    other.orderId == orderId &&
    other.paymentMethod == paymentMethod &&
    other.orderStatus == orderStatus &&
    other.checkoutUrl == checkoutUrl &&
    other.orderToken == orderToken &&
    other.bankTransfer == bankTransfer;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (success.hashCode) +
    (orderId.hashCode) +
    (paymentMethod == null ? 0 : paymentMethod!.hashCode) +
    (orderStatus == null ? 0 : orderStatus!.hashCode) +
    (checkoutUrl == null ? 0 : checkoutUrl!.hashCode) +
    (orderToken == null ? 0 : orderToken!.hashCode) +
    (bankTransfer == null ? 0 : bankTransfer!.hashCode);

  @override
  String toString() => 'ApiCheckoutPost200Response[success=$success, orderId=$orderId, paymentMethod=$paymentMethod, orderStatus=$orderStatus, checkoutUrl=$checkoutUrl, orderToken=$orderToken, bankTransfer=$bankTransfer]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'success'] = this.success;
      json[r'order_id'] = this.orderId;
    if (this.paymentMethod != null) {
      json[r'payment_method'] = this.paymentMethod;
    } else {
      json[r'payment_method'] = null;
    }
    if (this.orderStatus != null) {
      json[r'order_status'] = this.orderStatus;
    } else {
      json[r'order_status'] = null;
    }
    if (this.checkoutUrl != null) {
      json[r'checkout_url'] = this.checkoutUrl;
    } else {
      json[r'checkout_url'] = null;
    }
    if (this.orderToken != null) {
      json[r'order_token'] = this.orderToken;
    } else {
      json[r'order_token'] = null;
    }
    if (this.bankTransfer != null) {
      json[r'bank_transfer'] = this.bankTransfer;
    } else {
      json[r'bank_transfer'] = null;
    }
    return json;
  }

  /// Returns a new [ApiCheckoutPost200Response] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ApiCheckoutPost200Response? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'success'), 'Required key "ApiCheckoutPost200Response[success]" is missing from JSON.');
        assert(json[r'success'] != null, 'Required key "ApiCheckoutPost200Response[success]" has a null value in JSON.');
        assert(json.containsKey(r'order_id'), 'Required key "ApiCheckoutPost200Response[order_id]" is missing from JSON.');
        assert(json[r'order_id'] != null, 'Required key "ApiCheckoutPost200Response[order_id]" has a null value in JSON.');
        return true;
      }());

      return ApiCheckoutPost200Response(
        success: mapValueOfType<bool>(json, r'success')!,
        orderId: mapValueOfType<String>(json, r'order_id')!,
        paymentMethod: ApiCheckoutPost200ResponsePaymentMethodEnum.fromJson(json[r'payment_method']),
        orderStatus: mapValueOfType<String>(json, r'order_status'),
        checkoutUrl: mapValueOfType<String>(json, r'checkout_url'),
        orderToken: mapValueOfType<String>(json, r'order_token'),
        bankTransfer: ApiCheckoutPost200ResponseBankTransfer.fromJson(json[r'bank_transfer']),
      );
    }
    return null;
  }

  static List<ApiCheckoutPost200Response> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <ApiCheckoutPost200Response>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ApiCheckoutPost200Response.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ApiCheckoutPost200Response> mapFromJson(dynamic json) {
    final map = <String, ApiCheckoutPost200Response>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ApiCheckoutPost200Response.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ApiCheckoutPost200Response-objects as value to a dart map
  static Map<String, List<ApiCheckoutPost200Response>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<ApiCheckoutPost200Response>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ApiCheckoutPost200Response.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'success',
    'order_id',
  };
}


class ApiCheckoutPost200ResponsePaymentMethodEnum {
  /// Instantiate a new enum with the provided [value].
  const ApiCheckoutPost200ResponsePaymentMethodEnum._(this.value);

  /// The underlying value of this enum member.
  final String value;

  @override
  String toString() => value;

  String toJson() => value;

  static const cod = ApiCheckoutPost200ResponsePaymentMethodEnum._(r'cod');
  static const bankTransfer = ApiCheckoutPost200ResponsePaymentMethodEnum._(r'bank_transfer');
  static const stripe = ApiCheckoutPost200ResponsePaymentMethodEnum._(r'stripe');

  /// List of all possible values in this [enum][ApiCheckoutPost200ResponsePaymentMethodEnum].
  static const values = <ApiCheckoutPost200ResponsePaymentMethodEnum>[
    cod,
    bankTransfer,
    stripe,
  ];

  static ApiCheckoutPost200ResponsePaymentMethodEnum? fromJson(dynamic value) => ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer().decode(value);

  static List<ApiCheckoutPost200ResponsePaymentMethodEnum> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <ApiCheckoutPost200ResponsePaymentMethodEnum>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ApiCheckoutPost200ResponsePaymentMethodEnum.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ApiCheckoutPost200ResponsePaymentMethodEnum] to String,
/// and [decode] dynamic data back to [ApiCheckoutPost200ResponsePaymentMethodEnum].
class ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer {
  factory ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer() => _instance ??= const ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer._();

  const ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer._();

  String encode(ApiCheckoutPost200ResponsePaymentMethodEnum data) => data.value;

  /// Decodes a [dynamic value][data] to a ApiCheckoutPost200ResponsePaymentMethodEnum.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ApiCheckoutPost200ResponsePaymentMethodEnum? decode(dynamic data, {bool allowNull = true}) {
    if (data != null) {
      switch (data) {
        case r'cod': return ApiCheckoutPost200ResponsePaymentMethodEnum.cod;
        case r'bank_transfer': return ApiCheckoutPost200ResponsePaymentMethodEnum.bankTransfer;
        case r'stripe': return ApiCheckoutPost200ResponsePaymentMethodEnum.stripe;
        default:
          if (!allowNull) {
            throw ArgumentError('Unknown enum value to decode: $data');
          }
      }
    }
    return null;
  }

  /// Singleton [ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer] instance.
  static ApiCheckoutPost200ResponsePaymentMethodEnumTypeTransformer? _instance;
}


