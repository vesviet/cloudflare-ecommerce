# DefaultAPI

All URIs are relative to *https://api-shop.tanhdev.com*

Method | HTTP request | Description
------------- | ------------- | -------------
[**apiCategoriesGet**](DefaultAPI.md#apicategoriesget) | **GET** /api/categories | List categories
[**apiCheckoutPost**](DefaultAPI.md#apicheckoutpost) | **POST** /api/checkout | Create checkout order
[**apiCheckoutShippingEstimateGet**](DefaultAPI.md#apicheckoutshippingestimateget) | **GET** /api/checkout/shipping-estimate | Estimate shipping fee
[**apiFlashSalesActiveGet**](DefaultAPI.md#apiflashsalesactiveget) | **GET** /api/flash-sales/active | Get active flash sale
[**apiOrdersTrackPost**](DefaultAPI.md#apiorderstrackpost) | **POST** /api/orders/track | Track guest order
[**apiProductsGet**](DefaultAPI.md#apiproductsget) | **GET** /api/products | List products
[**apiProductsSlugGet**](DefaultAPI.md#apiproductsslugget) | **GET** /api/products/{slug} | Get product detail


# **apiCategoriesGet**
```swift
    open class func apiCategoriesGet(completion: @escaping (_ data: ApiCategoriesGet200Response?, _ error: Error?) -> Void)
```

List categories

Retrieve the nested storefront category tree.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK


// List categories
DefaultAPI.apiCategoriesGet() { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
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
```swift
    open class func apiCheckoutPost(checkout: Checkout? = nil, completion: @escaping (_ data: ApiCheckoutPost200Response?, _ error: Error?) -> Void)
```

Create checkout order

Validate inventory, calculate pricing/discounts, create order, and initialize payment session.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK

let checkout = Checkout(email: "email_example", customerId: 123, couponCode: "couponCode_example", locationId: "locationId_example", address: Checkout_address(fullname: "fullname_example", address: "address_example", zipcode: "zipcode_example"), shippingAddressJson: "TODO", billingAddressJson: "TODO", items: [Checkout_items_inner(variationId: "variationId_example", id: "id_example", quantity: 123)], affiliateId: "affiliateId_example", utmSource: "utmSource_example", utmMedium: "utmMedium_example", utmCampaign: "utmCampaign_example", acceptsMarketing: Checkout_accepts_marketing(), turnstileToken: "turnstileToken_example", paymentMethod: "paymentMethod_example", selectedAddressId: 123, guestAddress: "TODO", redeemPoints: 123, isB2b: false, b2bCompany: "b2bCompany_example", b2bVatId: "b2bVatId_example") // Checkout |  (optional)

// Create checkout order
DefaultAPI.apiCheckoutPost(checkout: checkout) { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **checkout** | [**Checkout**](Checkout.md) |  | [optional] 

### Return type

[**ApiCheckoutPost200Response**](ApiCheckoutPost200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiCheckoutShippingEstimateGet**
```swift
    open class func apiCheckoutShippingEstimateGet(postcode: String? = nil, completion: @escaping (_ data: ApiCheckoutShippingEstimateGet200Response?, _ error: Error?) -> Void)
```

Estimate shipping fee

Estimate shipping fee in VND for a given destination postcode.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK

let postcode = "postcode_example" // String |  (optional)

// Estimate shipping fee
DefaultAPI.apiCheckoutShippingEstimateGet(postcode: postcode) { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **postcode** | **String** |  | [optional] 

### Return type

[**ApiCheckoutShippingEstimateGet200Response**](ApiCheckoutShippingEstimateGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiFlashSalesActiveGet**
```swift
    open class func apiFlashSalesActiveGet(completion: @escaping (_ data: ApiFlashSalesActiveGet200Response?, _ error: Error?) -> Void)
```

Get active flash sale

Retrieve the currently active flash sale campaign, countdown metadata, and discounted items.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK


// Get active flash sale
DefaultAPI.apiFlashSalesActiveGet() { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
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
```swift
    open class func apiOrdersTrackPost(apiOrdersTrackPostRequest: ApiOrdersTrackPostRequest? = nil, completion: @escaping (_ data: ApiOrdersTrackPost200Response?, _ error: Error?) -> Void)
```

Track guest order

Look up sanitized order status and line items for a guest order by order_id and matching email.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK

let apiOrdersTrackPostRequest = _api_orders_track_post_request(orderId: "orderId_example", email: "email_example") // ApiOrdersTrackPostRequest |  (optional)

// Track guest order
DefaultAPI.apiOrdersTrackPost(apiOrdersTrackPostRequest: apiOrdersTrackPostRequest) { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **apiOrdersTrackPostRequest** | [**ApiOrdersTrackPostRequest**](ApiOrdersTrackPostRequest.md) |  | [optional] 

### Return type

[**ApiOrdersTrackPost200Response**](ApiOrdersTrackPost200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiProductsGet**
```swift
    open class func apiProductsGet(category: String? = nil, limit: Int? = nil, offset: Int? = nil, completion: @escaping (_ data: ApiProductsGet200Response?, _ error: Error?) -> Void)
```

List products

List published products, optionally filtered by category slug with pagination.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK

let category = "category_example" // String |  (optional)
let limit = 987 // Int |  (optional)
let offset = 987 // Int |  (optional)

// List products
DefaultAPI.apiProductsGet(category: category, limit: limit, offset: offset) { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **category** | **String** |  | [optional] 
 **limit** | **Int** |  | [optional] 
 **offset** | **Int** |  | [optional] 

### Return type

[**ApiProductsGet200Response**](ApiProductsGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiProductsSlugGet**
```swift
    open class func apiProductsSlugGet(slug: String, completion: @escaping (_ data: ApiProductsSlugGet200Response?, _ error: Error?) -> Void)
```

Get product detail

Fetch a single published product and its variations by slug or ID.

### Example
```swift
// The following code samples are still beta. For any issue, please report via http://github.com/OpenAPITools/openapi-generator/issues/new
import AuraApiSDK

let slug = "slug_example" // String | 

// Get product detail
DefaultAPI.apiProductsSlugGet(slug: slug) { (response, error) in
    guard error == nil else {
        print(error)
        return
    }

    if (response) {
        dump(response)
    }
}
```

### Parameters

Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **slug** | **String** |  | 

### Return type

[**ApiProductsSlugGet200Response**](ApiProductsSlugGet200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

