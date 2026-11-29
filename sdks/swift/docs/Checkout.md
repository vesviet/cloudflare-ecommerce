# Checkout

## Properties
Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**email** | **String** |  | [optional] 
**customerId** | **UUID** |  | [optional] 
**couponCode** | **String** |  | [optional] 
**locationId** | **String** |  | [optional] 
**address** | [**CheckoutAddress**](CheckoutAddress.md) |  | [optional] 
**shippingAddressJson** | **[String: AnyCodable]** |  | [optional] 
**billingAddressJson** | **[String: AnyCodable]** |  | [optional] 
**items** | [CheckoutItemsInner] |  | 
**affiliateId** | **String** |  | [optional] 
**utmSource** | **String** |  | [optional] 
**utmMedium** | **String** |  | [optional] 
**utmCampaign** | **String** |  | [optional] 
**acceptsMarketing** | [**CheckoutAcceptsMarketing**](CheckoutAcceptsMarketing.md) |  | [optional] 
**turnstileToken** | **String** |  | [optional] 
**paymentMethod** | **String** |  | [optional] [default to .cod]
**selectedAddressId** | **UUID** |  | [optional] 
**guestAddress** | **[String: AnyCodable]** |  | [optional] 
**redeemPoints** | **Int** |  | [optional] 
**isB2b** | **Bool** |  | [optional] 
**b2bCompany** | **String** |  | [optional] 
**b2bVatId** | **String** |  | [optional] 

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


