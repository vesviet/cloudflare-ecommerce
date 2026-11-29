//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

library openapi.api;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:collection/collection.dart';
import 'package:http/http.dart';
import 'package:intl/intl.dart';
import 'package:meta/meta.dart';

part 'api_client.dart';
part 'api_helper.dart';
part 'api_exception.dart';
part 'auth/authentication.dart';
part 'auth/api_key_auth.dart';
part 'auth/oauth.dart';
part 'auth/http_basic_auth.dart';
part 'auth/http_bearer_auth.dart';

part 'api/default_api.dart';

part 'model/api_categories_get200_response.dart';
part 'model/api_checkout_post200_response.dart';
part 'model/api_checkout_post200_response_bank_transfer.dart';
part 'model/api_checkout_shipping_estimate_get200_response.dart';
part 'model/api_flash_sales_active_get200_response.dart';
part 'model/api_orders_track_post200_response.dart';
part 'model/api_orders_track_post_request.dart';
part 'model/api_products_get200_response.dart';
part 'model/api_products_slug_get200_response.dart';
part 'model/checkout.dart';
part 'model/checkout_accepts_marketing.dart';
part 'model/checkout_address.dart';
part 'model/checkout_items_inner.dart';
part 'model/coupon.dart';
part 'model/error_response.dart';
part 'model/fulfillment.dart';
part 'model/fulfillment_items_inner.dart';
part 'model/product.dart';
part 'model/rma.dart';
part 'model/review.dart';
part 'model/track_order.dart';
part 'model/wishlist.dart';


/// An [ApiClient] instance that uses the default values obtained from
/// the OpenAPI specification file.
var defaultApiClient = ApiClient();

const _delimiters = {'csv': ',', 'ssv': ' ', 'tsv': '\t', 'pipes': '|'};
const _dateEpochMarker = 'epoch';
const _deepEquality = DeepCollectionEquality();
final _dateFormatter = DateFormat('yyyy-MM-dd');
final _regList = RegExp(r'^List<(.*)>$');
final _regSet = RegExp(r'^Set<(.*)>$');
final _regMap = RegExp(r'^Map<String,(.*)>$');

bool _isEpochMarker(String? pattern) => pattern == _dateEpochMarker || pattern == '/$_dateEpochMarker/';
