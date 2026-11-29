//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;


class DefaultApi {
  DefaultApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// List categories
  ///
  /// Retrieve the nested storefront category tree.
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> apiCategoriesGetWithHttpInfo() async {
    // ignore: prefer_const_declarations
    final path = r'/api/categories';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// List categories
  ///
  /// Retrieve the nested storefront category tree.
  Future<ApiCategoriesGet200Response?> apiCategoriesGet() async {
    final response = await apiCategoriesGetWithHttpInfo();
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiCategoriesGet200Response',) as ApiCategoriesGet200Response;
    
    }
    return null;
  }

  /// Create checkout order
  ///
  /// Validate inventory, calculate pricing/discounts, create order, and initialize payment session.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [Checkout] checkout:
  Future<Response> apiCheckoutPostWithHttpInfo({ Checkout? checkout, }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/checkout';

    // ignore: prefer_final_locals
    Object? postBody = checkout;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];


    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// Create checkout order
  ///
  /// Validate inventory, calculate pricing/discounts, create order, and initialize payment session.
  ///
  /// Parameters:
  ///
  /// * [Checkout] checkout:
  Future<ApiCheckoutPost200Response?> apiCheckoutPost({ Checkout? checkout, }) async {
    final response = await apiCheckoutPostWithHttpInfo( checkout: checkout, );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiCheckoutPost200Response',) as ApiCheckoutPost200Response;
    
    }
    return null;
  }

  /// Estimate shipping fee
  ///
  /// Estimate shipping fee in VND for a given destination postcode.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] postcode:
  Future<Response> apiCheckoutShippingEstimateGetWithHttpInfo({ String? postcode, }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/checkout/shipping-estimate';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (postcode != null) {
      queryParams.addAll(_queryParams('', 'postcode', postcode));
    }

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// Estimate shipping fee
  ///
  /// Estimate shipping fee in VND for a given destination postcode.
  ///
  /// Parameters:
  ///
  /// * [String] postcode:
  Future<ApiCheckoutShippingEstimateGet200Response?> apiCheckoutShippingEstimateGet({ String? postcode, }) async {
    final response = await apiCheckoutShippingEstimateGetWithHttpInfo( postcode: postcode, );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiCheckoutShippingEstimateGet200Response',) as ApiCheckoutShippingEstimateGet200Response;
    
    }
    return null;
  }

  /// Get active flash sale
  ///
  /// Retrieve the currently active flash sale campaign, countdown metadata, and discounted items.
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> apiFlashSalesActiveGetWithHttpInfo() async {
    // ignore: prefer_const_declarations
    final path = r'/api/flash-sales/active';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// Get active flash sale
  ///
  /// Retrieve the currently active flash sale campaign, countdown metadata, and discounted items.
  Future<ApiFlashSalesActiveGet200Response?> apiFlashSalesActiveGet() async {
    final response = await apiFlashSalesActiveGetWithHttpInfo();
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiFlashSalesActiveGet200Response',) as ApiFlashSalesActiveGet200Response;
    
    }
    return null;
  }

  /// Track guest order
  ///
  /// Look up sanitized order status and line items for a guest order by order_id and matching email.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ApiOrdersTrackPostRequest] apiOrdersTrackPostRequest:
  Future<Response> apiOrdersTrackPostWithHttpInfo({ ApiOrdersTrackPostRequest? apiOrdersTrackPostRequest, }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/orders/track';

    // ignore: prefer_final_locals
    Object? postBody = apiOrdersTrackPostRequest;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];


    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// Track guest order
  ///
  /// Look up sanitized order status and line items for a guest order by order_id and matching email.
  ///
  /// Parameters:
  ///
  /// * [ApiOrdersTrackPostRequest] apiOrdersTrackPostRequest:
  Future<ApiOrdersTrackPost200Response?> apiOrdersTrackPost({ ApiOrdersTrackPostRequest? apiOrdersTrackPostRequest, }) async {
    final response = await apiOrdersTrackPostWithHttpInfo( apiOrdersTrackPostRequest: apiOrdersTrackPostRequest, );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiOrdersTrackPost200Response',) as ApiOrdersTrackPost200Response;
    
    }
    return null;
  }

  /// List products
  ///
  /// List published products, optionally filtered by category slug with pagination.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] category:
  ///
  /// * [int] limit:
  ///
  /// * [int] offset:
  Future<Response> apiProductsGetWithHttpInfo({ String? category, int? limit, int? offset, }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/products';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (category != null) {
      queryParams.addAll(_queryParams('', 'category', category));
    }
    if (limit != null) {
      queryParams.addAll(_queryParams('', 'limit', limit));
    }
    if (offset != null) {
      queryParams.addAll(_queryParams('', 'offset', offset));
    }

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// List products
  ///
  /// List published products, optionally filtered by category slug with pagination.
  ///
  /// Parameters:
  ///
  /// * [String] category:
  ///
  /// * [int] limit:
  ///
  /// * [int] offset:
  Future<ApiProductsGet200Response?> apiProductsGet({ String? category, int? limit, int? offset, }) async {
    final response = await apiProductsGetWithHttpInfo( category: category, limit: limit, offset: offset, );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiProductsGet200Response',) as ApiProductsGet200Response;
    
    }
    return null;
  }

  /// Get product detail
  ///
  /// Fetch a single published product and its variations by slug or ID.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] slug (required):
  Future<Response> apiProductsSlugGetWithHttpInfo(String slug,) async {
    // ignore: prefer_const_declarations
    final path = r'/api/products/{slug}'
      .replaceAll('{slug}', slug);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
    );
  }

  /// Get product detail
  ///
  /// Fetch a single published product and its variations by slug or ID.
  ///
  /// Parameters:
  ///
  /// * [String] slug (required):
  Future<ApiProductsSlugGet200Response?> apiProductsSlugGet(String slug,) async {
    final response = await apiProductsSlugGetWithHttpInfo(slug,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'ApiProductsSlugGet200Response',) as ApiProductsSlugGet200Response;
    
    }
    return null;
  }
}
