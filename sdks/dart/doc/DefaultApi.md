# aura_api_sdk.api.DefaultApi

## Load the API package
```dart
import 'package:aura_api_sdk/api.dart';
```

All URIs are relative to *https://api-shop.tanhdev.com*

Method | HTTP request | Description
------------- | ------------- | -------------
[**apiCategoriesGet**](DefaultApi.md#apicategoriesget) | **GET** /api/categories | List categories
[**apiCheckoutPost**](DefaultApi.md#apicheckoutpost) | **POST** /api/checkout | Create checkout order
[**apiCheckoutShippingEstimateGet**](DefaultApi.md#apicheckoutshippingestimateget) | **GET** /api/checkout/shipping-estimate | Estimate shipping fee
[**apiFlashSalesActiveGet**](DefaultApi.md#apiflashsalesactiveget) | **GET** /api/flash-sales/active | Get active flash sale
[**apiOrdersTrackPost**](DefaultApi.md#apiorderstrackpost) | **POST** /api/orders/track | Track guest order
[**apiProductsGet**](DefaultApi.md#apiproductsget) | **GET** /api/products | List products
[**apiProductsSlugGet**](DefaultApi.md#apiproductsslugget) | **GET** /api/products/{slug} | Get product detail


# **apiCategoriesGet**
> ApiCategoriesGet200Response apiCategoriesGet()

List categories

Retrieve the nested storefront category tree.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();

try {
    final result = api_instance.apiCategoriesGet();
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiCategoriesGet: $e\n');
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ApiCategoriesGet200Response**](ApiCategoriesGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiCheckoutPost**
> ApiCheckoutPost200Response apiCheckoutPost(checkout)

Create checkout order

Validate inventory, calculate pricing/discounts, create order, and initialize payment session.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();
final checkout = Checkout(); // Checkout | 

try {
    final result = api_instance.apiCheckoutPost(checkout);
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiCheckoutPost: $e\n');
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **checkout** | [**Checkout**](Checkout.md)|  | [optional] 

### Return type

[**ApiCheckoutPost200Response**](ApiCheckoutPost200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiCheckoutShippingEstimateGet**
> ApiCheckoutShippingEstimateGet200Response apiCheckoutShippingEstimateGet(postcode)

Estimate shipping fee

Estimate shipping fee in VND for a given destination postcode.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();
final postcode = postcode_example; // String | 

try {
    final result = api_instance.apiCheckoutShippingEstimateGet(postcode);
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiCheckoutShippingEstimateGet: $e\n');
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **postcode** | **String**|  | [optional] 

### Return type

[**ApiCheckoutShippingEstimateGet200Response**](ApiCheckoutShippingEstimateGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiFlashSalesActiveGet**
> ApiFlashSalesActiveGet200Response apiFlashSalesActiveGet()

Get active flash sale

Retrieve the currently active flash sale campaign, countdown metadata, and discounted items.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();

try {
    final result = api_instance.apiFlashSalesActiveGet();
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiFlashSalesActiveGet: $e\n');
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ApiFlashSalesActiveGet200Response**](ApiFlashSalesActiveGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiOrdersTrackPost**
> ApiOrdersTrackPost200Response apiOrdersTrackPost(apiOrdersTrackPostRequest)

Track guest order

Look up sanitized order status and line items for a guest order by order_id and matching email.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();
final apiOrdersTrackPostRequest = ApiOrdersTrackPostRequest(); // ApiOrdersTrackPostRequest | 

try {
    final result = api_instance.apiOrdersTrackPost(apiOrdersTrackPostRequest);
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiOrdersTrackPost: $e\n');
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **apiOrdersTrackPostRequest** | [**ApiOrdersTrackPostRequest**](ApiOrdersTrackPostRequest.md)|  | [optional] 

### Return type

[**ApiOrdersTrackPost200Response**](ApiOrdersTrackPost200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiProductsGet**
> ApiProductsGet200Response apiProductsGet(category, limit, offset)

List products

List published products, optionally filtered by category slug with pagination.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();
final category = category_example; // String | 
final limit = 56; // int | 
final offset = 56; // int | 

try {
    final result = api_instance.apiProductsGet(category, limit, offset);
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiProductsGet: $e\n');
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **category** | **String**|  | [optional] 
 **limit** | **int**|  | [optional] 
 **offset** | **int**|  | [optional] 

### Return type

[**ApiProductsGet200Response**](ApiProductsGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiProductsSlugGet**
> ApiProductsSlugGet200Response apiProductsSlugGet(slug)

Get product detail

Fetch a single published product and its variations by slug or ID.

### Example
```dart
import 'package:aura_api_sdk/api.dart';

final api_instance = DefaultApi();
final slug = slug_example; // String | 

try {
    final result = api_instance.apiProductsSlugGet(slug);
    print(result);
} catch (e) {
    print('Exception when calling DefaultApi->apiProductsSlugGet: $e\n');
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **slug** | **String**|  | 

### Return type

[**ApiProductsSlugGet200Response**](ApiProductsSlugGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

