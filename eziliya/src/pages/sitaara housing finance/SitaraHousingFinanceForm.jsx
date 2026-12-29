import React, { useState, useEffect } from 'react';
import styles from '../../components/au small finance/Ausmallfinanceform.module.css';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import StageCalculater from '../../components/stage calculater/StageCalculater';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/** Serialize form values for React Router state; map file fields to data URLs and align report keys. */
function buildReportPayload(data) {
    const out = {};

    // First, copy all original fields (PascalCase from backend)
    for (const [k, v] of Object.entries(data)) {
        if (v != null && v !== '') {
            out[k] = v;
        }
    }

    const copyIf = (from, to) => {
        if (out[from] != null && out[from] !== '') out[to] = out[from];
    };

    // Map PascalCase backend fields to camelCase frontend fields
    const fieldMappings = {
        'ApplicantsNames': 'applicantsName',
        'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
        'DateofSiteVisit': 'dateOfSiteVisit',
        'DateofReportrelease': 'dateOfReportRelease',
        'ProposalIdApplicationNo': 'proposalIdApplicationNo',
        'TransactionType': 'transactionType',
        'BranchnameID': 'branchNameId',
        'Requestfrom': 'requestFrom',
        'NameofCurrentOwnerSeller': 'nameOfCurrentOwnerSeller',
        'NameofthePersonmetAtasite': 'nameOfPersonMetAtSite',
        'ContactDetailsOfPersonmetAtsite': 'contactDetailsOfPersonMetAtSite',
        'AddressAsperTRF': 'addressAsPerTRF',
        'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
        'AddressasperActualAtsite': 'addressAsPerActualSite',
        'StatusHolding': 'statusHolding',
        'DeleveryAgency': 'deliveryAgency',
        'TypeofProperty': 'typeOfProperty',
        'NameoftheState': 'nameOfState',
        'MainLocality': 'mainLocality',
        'SubLocality': 'subLocality',
        'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
        'NearestLandmark': 'nearestLandmark',
        'Pincode': 'pincode',
        'Occupationstatus': 'occupationStatus',
        'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
        'NameoftheCityTownVillage': 'nameOfCityTownVillage',
        'RoofConstructionType': 'roofConstructionType',
        'TypeofStructure': 'typeOfStructure',
        'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
        'LocatedonfloorNo': 'locatedOnFloorNo',
        'ExternalFinishing': 'externalFinishing',
        'InternalFinishing': 'internalFinishing',
        'TypesofFlooring': 'typesOfFlooring',
        'PresentAgeofBuilding': 'presentAgeOfBuilding',
        'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
        'Latitude': 'latitude',
        'Longitude': 'longitude',
        'InfrastructureintheArea': 'infrastructureInArea',
        'AmenitiesintheArea': 'amenitiesInArea',
        'ClassofLocality': 'classOfLocality',
        'TypeOfRoad': 'typeOfRoad',
        'WidthOfRoad': 'widthOfRoad',
        'ElectricficationElectricpole': 'electrification',
        'DistanceFromBusStopKM': 'distanceFromBusStop',
        'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
        'DistanceFromMainMarketKM': 'distanceFromMainMarket',
        'PropertyfallsunderSeismicZone': 'seismicZone',
        'PropertyfallsunderFloodZone': 'floodZone',
        'PropertyfallsunderCycloneZone': 'cycloneZone',
        'Uploadphotosatelitemap': 'satelliteMap',
        'UploadphotoHall': 'hallPhoto',
        'UploadphotoKichen': 'kitchenPhoto',
        'UploadphotoBedroom': 'bedroomPhoto',
        'UploadphotoOtherroom': 'otherRoomPhoto',
        'UploadphotoOther': 'otherPhoto',
        'UploadphotoExternalPhoto': 'externalPhoto',
        'UploadphotoFrontSIte': 'frontSitePhoto',
        'UploadphotoRoadSIte': 'roadSitePhoto',
        'UploadphotoSelfiWithProperty': 'selfieWithProperty',
        'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
    };

    // Apply all field mappings
    for (const [from, to] of Object.entries(fieldMappings)) {
        copyIf(from, to);
    }

    // Additional mappings for special cases
    copyIf('RateRangeofinthelocality', 'RateRangeofinthelocality(RSpersq.ft.)');
    copyIf(
        'LocalityzoningtypeasperLatestDevelopmentMasterPlan',
        'Locality/zoning typeasperLatestDevelopmentMasterPlan'
    );

    // Legacy file mappings (keep for backward compatibility)
    const fileToReport = {
        satelliteMap: 'Uploadphotosatelitemap',
        hall: 'UploadphotoHall',
        kitchen: 'UploadphotoKichen',
        bedroom: 'UploadphotoBedroom',
        otherRoom: 'UploadphotoOtherRoom',
        otherPhoto: 'UploadphotoOtherPhoto',
        externalPhoto: 'UploadphotoExternalPhoto',
        frontSite: 'UploadphotoFrontSite',
        roadSite: 'UploadphotoRoadSite',
        selfieWithProperty: 'UploadphotoSelfieWithProperty',
        selfieWithPerson: 'UploadphotoSelfieWithPerson',
        firmBackgroundLogo: 'firmBackgroundLogo',
    };

    // Define photo labels for each field
    const photoLabels = {
        'Uploadphotosatelitemap': 'Satellite Map',
        'UploadphotoHall': 'Hall',
        'UploadphotoKichen': 'Kitchen',
        'UploadphotoBedroom': 'Bedroom',
        'UploadphotoOtherRoom': 'Other Room',
        'UploadphotoOtherPhoto': 'Other Photo',
        'UploadphotoExternalPhoto': 'External Photo',
        'UploadphotoFrontSite': 'Front Site',
        'UploadphotoRoadSite': 'Road Site',
        'UploadphotoSelfieWithProperty': 'Selfie with Property',
        'UploadphotoSelfieWithPerson': 'Selfie with Person'
    };

    // First pass: collect all uploaded photos with their original labels
    const uploadedPhotos = [];
    for (const [from, to] of Object.entries(fileToReport)) {
        if (out[from] != null && out[from] !== '') {
            uploadedPhotos.push({
                from,
                to,
                data: out[from],
                label: photoLabels[to] || to
            });
        }
    }

    // Second pass: fill placeholders in order with photos and labels
    // Define the order of photo placeholders
    const photoPlaceholders = [
        'Uploadphotosatelitemap',
        'UploadphotoHall',
        'UploadphotoKichen',
        'UploadphotoBedroom',
        'UploadphotoOtherRoom',
        'UploadphotoOtherPhoto',
        'UploadphotoExternalPhoto',
        'UploadphotoFrontSite',
        'UploadphotoRoadSite',
        'UploadphotoSelfieWithProperty',
        'UploadphotoSelfieWithPerson'
    ];

    let photoIndex = 0;
    for (const placeholder of photoPlaceholders) {
        if (photoIndex < uploadedPhotos.length) {
            // Assign the next uploaded photo to this placeholder
            out[placeholder] = uploadedPhotos[photoIndex].data;
            // Store the original label for this photo
            out[placeholder + '_label'] = uploadedPhotos[photoIndex].label;
            photoIndex++;
        }
    }

    console.log('=== buildReportPayload Complete ===');
    console.log('Input fields:', Object.keys(data).length);
    console.log('Output fields:', Object.keys(out).length);
    console.log('Sample mapped fields:', {
        applicantsName: out.applicantsName,
        dateOfTechnicalInitiation: out.dateOfTechnicalInitiation,
        proposalIdApplicationNo: out.proposalIdApplicationNo
    });

    return out;
}

export default function SitaraHousingFinanceForm() {
    const [formData, setFormData] = useState({});
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [savedFormId, setSavedFormId] = useState(null);
    const [saveMessage, setSaveMessage] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = 12;

    // Page titles for navigation
    const pageConfig = [
        { page: 1, title: 'General Information', section: 'general' },
        { page: 2, title: 'Basic Details', section: 'basic' },
        { page: 3, title: 'Boundaries & Dimensions', section: 'boundaries' },
        { page: 4, title: 'Area & Accommodation', section: 'area' },
        { page: 5, title: 'Building Approvals', section: 'approvals' },
        { page: 6, title: 'Property Valuation', section: 'valuation' },
        { page: 7, title: 'Flat/Shop Valuation', section: 'flat-valuation' },
        { page: 8, title: 'Construction Details', section: 'construction' },
        { page: 9, title: 'Reference Rate Details', section: 'guideline' },
        { page: 10, title: 'Remarks/Observations', section: 'remarks' },
        { page: 11, title: 'Declaration', section: 'declaration' },
        { page: 12, title: 'Photo Uploads', section: 'photos' }
    ];

    // Navigation handlers
    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handlePrevPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handlePageClick = (page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const [showCalculator, setShowCalculator] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    // Load existing form data if editing
    useEffect(() => {
        const loadFormData = async () => {
            const formId = location.state?.formId;
            if (formId) {
                try {
                    const response = await axios.get(`${API_BASE_URL}/ausmall-finance-form/${formId}`);

                    console.log('Form load response:', response.data); // Debug log

                    if (response.data.success && response.data.data) {
                        setSavedFormId(formId);
                        const loadedData = response.data.data;
                        console.log('Loaded form data from DB:', loadedData); // Debug log

                        // Convert PascalCase backend fields to camelCase frontend fields for display
                        const backendToFrontendMapping = {
                            'BankName': 'bankName',
                            'LoanAmount': 'loanAmount',
                            'NameofvaluationAgency': 'nameOfvaluationAgency',
                            'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
                            'ApplicantsNames': 'applicantsName',
                            'DateofSiteVisit': 'dateOfSiteVisit',
                            'Requestform': 'requestFrom',
                            'DateofReportrelease': 'dateOfReportRelease',
                            'ProposalIdApplicationNo': 'proposalIdApplicationNo',
                            'TransactionType': 'transactionType',
                            'BranchnameID': 'branchNameId',
                            'NameofCurrentOwnerSeller': 'currentOwnerSellerName',
                            'NameofthePersonmetAtasite': 'personMetAtSiteName',
                            'ContactDetailsOfPersonmetAtsite': 'contactNoForPersonMet',
                            'AddressAsperTRF': 'addressAsPerTRF',
                            'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
                            'AddressasperActualAtsite': 'addressAsPerActualSite',
                            'StatusHolding': 'statusHolding',
                            'DeleveryAgency': 'deliveryAgency',
                            'TypeofProperty': 'typeOfProperty',
                            'NameoftheState': 'nameOfState',
                            'MainLocality': 'mainLocality',
                            'SubLocality': 'subLocality',
                            'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
                            'NearestLandmark': 'nearestLandmark',
                            'Pincode': 'pincode',
                            'Occupationstatus': 'occupationStatus',
                            'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
                            'NameoftheCityTownVillage': 'nameOfCityTownVillage',
                            'RoofConstructionType': 'roofConstructionType',
                            'TypeofStructure': 'typeOfStructure',
                            'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
                            'LocatedonfloorNo': 'locatedOnFloorNo',
                            'ExternalFinishing': 'externalFinishing',
                            'InternalFinishing': 'internalFinishing',
                            'TypesofFlooring': 'typesOfFlooring',
                            'PresentAgeofBuilding': 'presentAgeOfBuilding',
                            'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
                            'Latitude': 'latitude',
                            'Longitude': 'longitude',
                            'InfrastructureintheArea': 'infrastructureInArea',
                            'AmenitiesintheArea': 'amenitiesInArea',
                            'ClassofLocality': 'classOfLocality',
                            'TypeOfRoad': 'typeOfRoad',
                            'WidthOfRoad': 'widthOfRoad',
                            'ElectricficationElectricpole': 'electrification',
                            'DistanceFromBusStopKM': 'distanceFromBusStop',
                            'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
                            'DistanceFromMainMarketKM': 'distanceFromMainMarket',
                            'PropertyfallsunderSeismicZone': 'seismicZone',
                            'PropertyfallsunderFloodZone': 'floodZone',
                            'PropertyfallsunderCycloneZone': 'cycloneZone',
                            'Uploadphotosatelitemap': 'satelliteMap',
                            'UploadphotoHall': 'hall',
                            'UploadphotoKichen': 'kitchen',
                            'UploadphotoBedroom': 'bedroom',
                            'UploadphotoOtherroom': 'otherRoom',
                            'UploadphotoOther': 'otherPhoto',
                            'UploadphotoExternalPhoto': 'externalPhoto',
                            'UploadphotoFrontSIte': 'frontSite',
                            'UploadphotoRoadSIte': 'roadSite',
                            'UploadphotoSelfiWithProperty': 'selfieWithProperty',
                            'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
                        };

                        const convertedData = {};

                        // Convert backend fields to frontend fields
                        for (const [backendKey, frontendKey] of Object.entries(backendToFrontendMapping)) {
                            if (loadedData[backendKey] !== undefined && loadedData[backendKey] !== null && loadedData[backendKey] !== '') {
                                convertedData[frontendKey] = loadedData[backendKey];
                            }
                        }

                        // Also keep original PascalCase fields for compatibility
                        for (const [key, value] of Object.entries(loadedData)) {
                            if (!backendToFrontendMapping[key] && value !== undefined && value !== null && value !== '') {
                                convertedData[key] = value;
                            }
                        }

                        console.log('Converted data for frontend:', convertedData);
                        console.log('Photo fields loaded:', {
                            satelliteMap: convertedData.satelliteMap ? 'YES' : 'NO',
                            hall: convertedData.hall ? 'YES' : 'NO',
                            kitchen: convertedData.kitchen ? 'YES' : 'NO'
                        });

                        setFormData(convertedData);
                    } else {
                        console.error('Invalid response structure:', response.data);
                        alert('Failed to load form data: Invalid response format');
                    }
                } catch (error) {
                    console.error('Error loading form:', error);
                    console.error('Error details:', error.response?.data);
                    alert(`Failed to load form data: ${error.response?.data?.message || error.message}`);
                }
            }
        };
        loadFormData();
    }, [location.state]);

    const handleChange = (e) => {
        const { name, value, type, checked, files } = e.target;
        console.log(`Field changed: ${name} = ${value}`); // Debug log

        // Handle file inputs
        if (type === 'file' && files && files[0]) {
            const file = files[0];
            setFormData((prev) => ({ ...prev, [name]: file }));
            return;
        }

        if (type === 'checkbox') {
            setFormData((prev) => ({ ...prev, [name]: checked }));
            return;
        }

        // Update form data and calculate dependent fields
        setFormData((prev) => {
            const updated = { ...prev, [name]: value };

            // Auto-calculate TotalValue when SBUA or AdoptedRate changes
            if (name === 'SBUA' || name === 'AdoptedRate') {
                const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
                const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;

                console.log('Auto-calc triggered:', { name, value, sbua, adoptedRate }); // Debug

                // Calculate: SBUA × Adopted Rate = Total Value
                const totalValue = sbua * adoptedRate;

                console.log('Calculated TotalValue:', totalValue); // Debug

                // Only update if both values are present
                if (sbua > 0 && adoptedRate > 0) {
                    updated.TotalValue = totalValue.toFixed(2);
                    console.log('Updated TotalValue:', updated.TotalValue); // Debug
                } else if (sbua === 0 || adoptedRate === 0) {
                    updated.TotalValue = '0';
                }

                // Also recalculate TotalFairMarketValue (for Flat/Shop/Office) when SBUA or AdoptedRate changes
                const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
                const newTotalValue = parseFloat(updated.TotalValue) || 0;

                // Calculate: (SBUA × Adopted Rate) + Additional Cost = Total Fair Market Value
                const totalFairMarketValue = newTotalValue + additionalsCost;

                if (newTotalValue > 0 || additionalsCost > 0) {
                    updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);
                } else {
                    updated.TotalFairMarketValue = '0';
                }
            }

            // Auto-calculate TotalFairMarketValue (for Flat/Shop/Office) when TotalValue or AdditionalsCost changes
            if (name === 'TotalValue' || name === 'AdditionalsCost') {
                const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
                const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;

                console.log('TotalValue + AdditionalsCost calculation:', {
                    name,
                    value,
                    totalValue,
                    additionalsCost
                }); // Debug

                // Calculate: Total Value + Additional Cost = Total Fair Market Value (for Flat/Shop/Office)
                const totalFairMarketValue = totalValue + additionalsCost;

                console.log('Calculated TotalFairMarketValue:', totalFairMarketValue); // Debug

                if (totalValue > 0 || additionalsCost > 0) {
                    updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);

                    console.log('Updated values:', {
                        TotalFairMarketValue: updated.TotalFairMarketValue
                    }); // Debug
                } else {
                    updated.TotalFairMarketValue = '0';
                }
            }

            // Auto-calculate TotalLandValue when LandPlotArea, RecommendedRate, or SpecialAmenities changes
            if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
                const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
                const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
                const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;

                // Calculate: (Land Area × Recommended Rate)  = Total Land Value
                const totalLandValue = (landPlotArea * recommendedRate) + specialAmenities;

                if (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) {
                    updated.TotalLandValue = totalLandValue.toFixed(2);
                } else {
                    updated.TotalLandValue = '0';
                }
            }

            // Auto-calculate Totalvalue when AdoptableBuiltUpArea or ConstructionCost changes
            if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
                const adoptableBuiltUpArea = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
                const constructionCost = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;

                // Calculate: Adoptable Built-up Area × Construction Cost = Total Construction Value
                const totalConstructionValue = adoptableBuiltUpArea * constructionCost;

                if (adoptableBuiltUpArea > 0 || constructionCost > 0) {
                    updated.Totalvalue = totalConstructionValue.toFixed(2);
                } else {
                    updated.Totalvalue = '0';
                }
            }

            // Auto-calculate TotalFairMarketValues (for Independent House/Bungalow) when Totalvalue, TotalLandValue, or AdditionalCosts changes
            if (name === 'Totalvalue' || name === 'TotalLandValue' || name === 'AdditionalCosts') {
                const totalConstructionValue = parseFloat(name === 'Totalvalue' ? value : prev.Totalvalue) || 0;
                const totalLandValue = parseFloat(name === 'TotalLandValue' ? value : prev.TotalLandValue) || 0;
                const additionalCosts = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;

                // Calculate: Total Land Value + Total Construction Value + Additional Amenities Cost = Total Fair Market Value (for Independent House/Bungalow)
                const totalFairMarketValueHouse = totalLandValue + totalConstructionValue + additionalCosts;

                if (totalConstructionValue > 0 || totalLandValue > 0 || additionalCosts > 0) {
                    updated.TotalFairMarketValues = totalFairMarketValueHouse.toFixed(2);
                } else {
                    updated.TotalFairMarketValues = '0';
                }
            }

            return updated;
        });
    };

    const handleImageChange = (fieldName, e) => {
        const file = e.target.files[0];
        if (file) {
            // Convert file to base64 data URL
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    [fieldName]: reader.result // Store base64 data URL
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveDraft = async () => {
        setIsSaving(true);
        setSaveMessage('');
        try {

            // Convert camelCase frontend fields to PascalCase backend fields
            const convertedData = {};

            // Field name mapping from frontend (camelCase) to backend (PascalCase)
            const fieldMapping = {
                'bankName': 'BankName',
                'loanAmount': 'LoanAmount',
                'nameOfvaluationAgency': 'NameofvaluationAgency',
                'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
                'applicantsName': 'ApplicantsNames',
                'dateOfSiteVisit': 'DateofSiteVisit',
                'requestFrom': 'Requestform',
                'dateOfReportRelease': 'DateofReportrelease',
                'proposalIdApplicationNo': 'ProposalIdApplicationNo',
                'transactionType': 'TransactionType',
                'branchNameId': 'BranchnameID',
                'requestedFrom': 'Requestfrom',
                'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
                'personMetAtSiteName': 'NameofthePersonmetAtasite',
                'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
                'addressAsPerTRF': 'AddressAsperTRF',
                'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
                'addressAsPerActualSite': 'AddressasperActualAtsite',
                'statusHolding': 'StatusHolding',
                'deliveryAgency': 'DeleveryAgency',
                'typeOfProperty': 'TypeofProperty',
                'nameOfState': 'NameoftheState',
                'mainLocality': 'MainLocality',
                'subLocality': 'SubLocality',
                'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
                'nearestLandmark': 'NearestLandmark',
                'pincode': 'Pincode',
                'occupationStatus': 'Occupationstatus',
                'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
                'propertyUsage': 'propertyUsage',
                'propertyIdentified': 'propertyidentified',
                'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
                'propertyIdentifiedThrough': 'propertyidentifiedThrough',
                'nameOfCityTownVillage': 'NameoftheCityTownVillage',
                'roofConstructionType': 'RoofConstructionType',
                'typeOfStructure': 'TypeofStructure',
                'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
                'locatedOnFloorNo': 'LocatedonfloorNo',
                'externalFinishing': 'ExternalFinishing',
                'internalFinishing': 'InternalFinishing',
                'typesOfFlooring': 'TypesofFlooring',
                'presentAgeOfBuilding': 'PresentAgeofBuilding',
                'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
                'latitude': 'Latitude',
                'longitude': 'Longitude',
                'infrastructureInArea': 'InfrastructureintheArea',
                'amenitiesInArea': 'AmenitiesintheArea',
                'classOfLocality': 'ClassofLocality',
                'typeOfRoad': 'TypeOfRoad',
                'widthOfRoad': 'WidthOfRoad',
                'electrification': 'ElectricficationElectricpole',
                'distanceFromBusStop': 'DistanceFromBusStopKM',
                'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
                'distanceFromMainMarket': 'DistanceFromMainMarketKM',
                'seismicZone': 'PropertyfallsunderSeismicZone',
                'floodZone': 'PropertyfallsunderFloodZone',
                'cycloneZone': 'PropertyfallsunderCycloneZone',
                'satelliteMap': 'Uploadphotosatelitemap',
                'hall': 'UploadphotoHall',
                'kitchen': 'UploadphotoKichen',
                'bedroom': 'UploadphotoBedroom',
                'otherRoom': 'UploadphotoOtherroom',
                'otherPhoto': 'UploadphotoOther',
                'externalPhoto': 'UploadphotoExternalPhoto',
                'frontSite': 'UploadphotoFrontSIte',
                'roadSite': 'UploadphotoRoadSIte',
                'selfieWithProperty': 'UploadphotoSelfiWithProperty',
                'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
            };

            // Convert all fields
            for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
                if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
                    convertedData[backendKey] = formData[frontendKey];
                }
            }

            // Also include any fields that are already in PascalCase (from loaded data)
            for (const [key, value] of Object.entries(formData)) {
                if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
                    convertedData[key] = value;
                }
            }

            // Send all form data directly (model expects flat structure)
            const payload = {
                ...convertedData,
                status: 'draft'
            };

            console.log('=== SAVE DRAFT DEBUG ===');
            console.log('Form Data being saved:', formData);
            console.log('Converted payload being sent:', payload);
            console.log('Number of fields:', Object.keys(payload).length);

            let response;
            const token = localStorage.getItem('token');
            const headers = {
                'Content-Type': 'application/json'
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            if (savedFormId) {
                // Update existing draft
                response = await axios.put(
                    `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
                    payload,
                    { headers }
                );
                console.log('Update response:', response.data);
                setSaveMessage('Draft updated successfully!');
                alert('Draft updated successfully!');
            } else {
                // Create new draft
                response = await axios.post(
                    `${API_BASE_URL}/ausmall-finance-form/create`,
                    payload,
                    { headers }
                );
                console.log('Create response:', response.data);
                setSavedFormId(response.data.data._id);
                setSaveMessage('Draft saved successfully! You can continue editing or submit when ready.');
                alert('Draft saved successfully! You can continue editing or submit when ready.');
            }

            // DO NOT navigate - stay on the form page so user can continue editing
        } catch (error) {
            console.error('Error saving draft:', error);
            console.error('Error details:', error.response?.data);
            alert(`Failed to save draft: ${error.response?.data?.message || error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsUploading(true);

        console.log('=== FORM SUBMISSION STARTED ===');
        console.log('Current formData:', formData);
        console.log('Number of fields:', Object.keys(formData).length);

        try {
            // Convert camelCase frontend fields to PascalCase backend fields
            const convertedData = {};

            // Field name mapping from frontend (camelCase) to backend (PascalCase)
            const fieldMapping = {
                'bankName': 'BankName',
                'loanAmount': 'LoanAmount',
                'nameOfvaluationAgency': 'NameofvaluationAgency',
                'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
                'applicantsName': 'ApplicantsNames',
                'dateOfSiteVisit': 'DateofSiteVisit',
                'requestFrom': 'Requestform',
                'dateOfReportRelease': 'DateofReportrelease',
                'proposalIdApplicationNo': 'ProposalIdApplicationNo',
                'transactionType': 'TransactionType',
                'branchNameId': 'BranchnameID',
                'requestedFrom': 'Requestfrom',
                'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
                'personMetAtSiteName': 'NameofthePersonmetAtasite',
                'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
                'addressAsPerTRF': 'AddressAsperTRF',
                'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
                'addressAsPerActualSite': 'AddressasperActualAtsite',
                'statusHolding': 'StatusHolding',
                'deliveryAgency': 'DeleveryAgency',
                'typeOfProperty': 'TypeofProperty',
                'nameOfState': 'NameoftheState',
                'mainLocality': 'MainLocality',
                'subLocality': 'SubLocality',
                'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
                'nearestLandmark': 'NearestLandmark',
                'pincode': 'Pincode',
                'occupationStatus': 'Occupationstatus',
                'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
                'propertyUsage': 'propertyUsage',
                'propertyIdentified': 'propertyidentified',
                'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
                'propertyIdentifiedThrough': 'propertyidentifiedThrough',
                'nameOfCityTownVillage': 'NameoftheCityTownVillage',
                'roofConstructionType': 'RoofConstructionType',
                'typeOfStructure': 'TypeofStructure',
                'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
                'locatedOnFloorNo': 'LocatedonfloorNo',
                'externalFinishing': 'ExternalFinishing',
                'internalFinishing': 'InternalFinishing',
                'typesOfFlooring': 'TypesofFlooring',
                'presentAgeOfBuilding': 'PresentAgeofBuilding',
                'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
                'latitude': 'Latitude',
                'longitude': 'Longitude',
                'infrastructureInArea': 'InfrastructureintheArea',
                'amenitiesInArea': 'AmenitiesintheArea',
                'classOfLocality': 'ClassofLocality',
                'typeOfRoad': 'TypeOfRoad',
                'widthOfRoad': 'WidthOfRoad',
                'electrification': 'ElectricficationElectricpole',
                'distanceFromBusStop': 'DistanceFromBusStopKM',
                'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
                'distanceFromMainMarket': 'DistanceFromMainMarketKM',
                'seismicZone': 'PropertyfallsunderSeismicZone',
                'floodZone': 'PropertyfallsunderFloodZone',
                'cycloneZone': 'PropertyfallsunderCycloneZone',
                'satelliteMap': 'Uploadphotosatelitemap',
                'hall': 'UploadphotoHall',
                'kitchen': 'UploadphotoKichen',
                'bedroom': 'UploadphotoBedroom',
                'otherRoom': 'UploadphotoOtherroom',
                'otherPhoto': 'UploadphotoOther',
                'externalPhoto': 'UploadphotoExternalPhoto',
                'frontSite': 'UploadphotoFrontSIte',
                'roadSite': 'UploadphotoRoadSIte',
                'selfieWithProperty': 'UploadphotoSelfiWithProperty',
                'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
            };

            // Convert all fields
            for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
                if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
                    convertedData[backendKey] = formData[frontendKey];
                }
            }

            // Also include any fields that are already in PascalCase (from loaded data)
            for (const [key, value] of Object.entries(formData)) {
                if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
                    convertedData[key] = value;
                }
            }

            // Update status to submitted and save to backend
            const payload = {
                ...convertedData,
                status: 'submitted'
            };

            console.log('Submitting form with status=submitted to backend...');

            const token = localStorage.getItem('token');
            const headers = {
                'Content-Type': 'application/json'
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            let response;
            if (savedFormId) {
                // Update existing form with submitted status
                response = await axios.put(
                    `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
                    payload,
                    { headers }
                );
                console.log('Form updated with submitted status:', response.data);
            } else {
                // Create new form with submitted status
                response = await axios.post(
                    `${API_BASE_URL}/ausmall-finance-form/create`,
                    payload,
                    { headers }
                );
                console.log('Form created with submitted status:', response.data);
                setSavedFormId(response.data.data._id);
            }

            // Build report payload for final report page
            const reportPayload = buildReportPayload(formData);

            console.log('Form data prepared for final report');
            console.log('Navigating to final report...');

            // Show success notification
            alert('Form submitted successfully! Redirecting to final report...');

            // Determine which final report to navigate to based on current path
            let reportRoute = '/Jana-report'; // default
            const currentPath = location.pathname;

            if (currentPath.includes('Sundaram')) {
                reportRoute = '/Sundaram-report';
            } else if (currentPath.includes('Cholamandalam')) {
                reportRoute = '/Cholamandalam-report';
            } else if (currentPath.includes('Godrejcapital')) {
                reportRoute = '/Godrejcapital-report';
            } else if (currentPath.includes('LandTfinance')) {
                reportRoute = '/LandTfinance-report';
            } else if (currentPath.includes('UgroCapital')) {
                reportRoute = '/UgroCapital-report';
            } else if (currentPath.includes('Nido')) {
                reportRoute = '/Nido-report';
            } else if (currentPath.includes('Idfc')) {
                reportRoute = '/Idfc-report';
            } else if (currentPath.includes('YesBank')) {
                reportRoute = '/YesBank-report';
            } else if (currentPath.includes('JalgaonBank')) {
                reportRoute = '/JalgaonBank-report';
            } else if (currentPath.includes('MotilalOswalBank')) {
                reportRoute = '/MotilalOswalBank-report';
            } else if (currentPath.includes('StarHousing')) {
                reportRoute = '/StarHousing-report';
            } else if (currentPath.includes('CapitalIndia')) {
                reportRoute = '/CapitalIndia-report';
            } else if (currentPath.includes('SvatantraHousingFinanceCorporation')) {
                reportRoute = '/SvatantraHousingFinanceCorporation-report';
            } else if (currentPath.includes('CreditSaisitionIndia')) {
                reportRoute = '/CreditSaisitionIndia-report';
            } else if (currentPath.includes('IflFinance')) {
                reportRoute = '/IflFinance-report';
            } else if (currentPath.includes('LaxmiIndiaFinance')) {
                reportRoute = '/LaxmiIndiaFinance-report';
            } else if (currentPath.includes('PeopleHomeFinance')) {
                reportRoute = '/PeopleHomeFinance-report';
            } else if (currentPath.includes('SitaraHousingFinance')) {
                reportRoute = '/SitaraHousingFinance-report';
            } else if (currentPath.includes('Smfg')) {
                reportRoute = '/Smfg-report';
            } else if (currentPath.includes('UnnatiFinserv')) {
                reportRoute = '/UnnatiFinserv-report';
            } else if (currentPath.includes('WesternCapital')) {
                reportRoute = '/WesternCapital-report';
            } else if (currentPath.includes('Jana')) {
                reportRoute = '/Jana-report';
            } else if (currentPath.includes('ausmallfinance')) {
                reportRoute = '/ausmallfinance-report';
            }

            console.log('Navigating to:', reportRoute);

            // Navigate to appropriate final report with formData
            navigate(reportRoute, {
                state: {
                    formData: reportPayload
                }
            });

        } catch (error) {
            console.error('Error submitting form:', error);
            console.error('Error details:', error.response?.data);
            alert(`Failed to submit form: ${error.response?.data?.message || error.message}`);
        } finally {
            setIsUploading(false);
        }
    };



    return (
        <div className={styles.container}>
            {/* Quick Access Navbar */}
            <nav className={styles.quickAccessNav}>
                <h3 className={styles.navTitle}>Quick Access Tools</h3>
                <div className={styles.quickAccessButtons}>
                    <a
                        href="https://mail.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.gmail}`}
                        title="Open Gmail"
                    >
                        <span className={styles.btnIcon}>✉</span>
                        <span>Gmail</span>
                    </a>
                    <a
                        href="https://web.whatsapp.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.whatsapp}`}
                        title="Open WhatsApp"
                    >
                        <span className={styles.btnIcon}>💬</span>
                        <span>WhatsApp</span>
                    </a>
                    <a
                        href="https://www.google.com/maps"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.maps}`}
                        title="Open Google Maps"
                    >
                        <span className={styles.btnIcon}>📍</span>
                        <span>Maps</span>
                    </a>
                    <a
                        href="https://chat.openai.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.chatgpt}`}
                        title="Open ChatGPT"
                    >
                        <span className={styles.btnIcon}>🤖</span>
                        <span>ChatGPT</span>
                    </a>
                    <a
                        href="https://eASR.igrmaharashtra.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.esar}`}
                        title="Maharashtra eSAR Rates"
                    >
                        <span className={styles.btnIcon}>₹</span>
                        <span>eSAR Rates</span>
                    </a>
                    <a
                        href="https://maharera.maharashtra.gov.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.maharera}`}
                        title="MahaRERA Search Project"
                    >
                        <span className={styles.btnIcon}>🏗</span>
                        <span>MahaRERA</span>
                    </a>
                    <button
                        type="button"
                        onClick={() => setShowCalculator(!showCalculator)}
                        className={`${styles.quickAccessBtn} ${styles.calculator}`}
                        title="Stage Calculator"
                    >
                        <span className={styles.btnIcon}>🧮</span>
                        <span>Stage Calculator</span>
                    </button>
                </div>
            </nav>

            {/* Stage Calculator Modal */}
            {showCalculator && (
                <div className={styles.calculatorModal}>
                    <div className={styles.calculatorModalContent}>
                        <button
                            className={styles.closeCalculator}
                            onClick={() => setShowCalculator(false)}
                            type="button"
                        >
                            ✕
                        </button>
                        <StageCalculater />
                    </div>
                </div>
            )}
            {/* Progress Bar */}
            <div className={styles.progressContainer}>
                <div className={styles.progressBar}>
                    <div
                        className={styles.progressBarFill}
                        style={{ width: `${((currentPage - 1) / (totalPages - 1)) * 100}%` }}
                    />
                    {pageConfig.map((config) => (
                        <div
                            key={config.page}
                            className={`${styles.progressStep} ${currentPage === config.page ? styles.active : ''
                                } ${currentPage > config.page ? styles.completed : ''}`}
                            onClick={() => handlePageClick(config.page)}
                        >
                            <div className={styles.stepCircle}>
                                {currentPage > config.page ? '' : config.page}
                            </div>
                            <span className={styles.stepLabel}>{config.title}</span>
                        </div>
                    ))}
                </div>
            </div>

<form className={styles.form} onSubmit={handleSubmit}>

    <h2 className={styles.pageTitle}>TECHNICAL VALUVATION REPORT</h2>

    {/* Page Content Wrapper */}
    <div className={styles.pageContent}>
        <h3 className={styles.pageTitle}>{pageConfig[currentPage - 1].title}</h3>

        {/* PAGE 1: General Information */}
        {currentPage === 1 && (
            <>
                <label htmlFor="bankName">Bank Name :</label><br />
                <input
                    list="BankNameList"
                    name='bankName'
                    id="bankName"
                    className={styles.input}
                    value={formData.bankName || formData.BankName || ''}
                    onChange={handleChange}
                />
                <datalist id="BankNameList">
                    <option value="AU Small Finance Bank">AU Small Finance Bank</option>
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="State Bank of India">State Bank of India</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                    <option value="Yes Bank">Yes Bank</option>
                    <option value="IDFC First Bank">IDFC First Bank</option>
                    <option value="Other">Other</option>
                </datalist><br />

                <label htmlFor="loanAmount">Loan Amount (₹) :</label><br />
                <input
                    type='number'
                    name='loanAmount'
                    id="loanAmount"
                    className={styles.input}
                    value={formData.loanAmount || formData.LoanAmount || ''}
                    onChange={handleChange}
                    placeholder="Enter loan amount"
                /><br />

                <div>
                    <span> Valuation report</span>
                </div>

                <div>
                    <label htmlFor='proposalIdApplicationNo'>Application Number :</label>
                    <input
                        type='text'
                        name='proposalIdApplicationNo'
                        id='proposalIdApplicationNo'
                        value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <label htmlFor='dateOfSiteVisit'>Date of Site Visit :</label>
                    <input
                        type='text'
                        name='dateOfSiteVisit'
                        id='dateOfSiteVisit'
                        value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <label htmlFor='dateOfReportRelease'>Date of Report  :</label>
                    <input
                        type='text'
                        name='dateOfReportRelease'
                        id='dateOfReportRelease'
                        value={formData.dateOfReportRelease || formData.DateOfReportRelease || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <span>4</span>
                    <label htmlFor='transactionType'>Product :</label>
                    <input
                        type='text'
                        name='transactionType'
                        id='transactionType'
                        value={formData.transactionType || formData.TransactionType || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <span>5</span>
                    <label htmlFor='currentOwnerSellerName'>Name Of Property Owner As Per Document:</label>
                    <input
                        type='text'
                        name='currentOwnerSellerName'
                        id='currentOwnerSellerName'
                        value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <span>6</span>
                    <label htmlFor="purchaseFrom">Purches From :</label>
                    <input
                        list="PurchaseFromList"
                        name='purchaseFrom'
                        id='purchaseFrom'
                        value={formData.purchaseFrom || formData.PurchaseFrom || ''}
                        onChange={handleChange}
                    />
                    <datalist id="PurchaseFromList">
                        <option value="INDIVIDUAL SELLER(SINGLE/JOINT) " />
                        <option value="DEVELOPMENT AUTHORITY" />
                        <option value="BUILDER" />
                        <option value="JOINT" />
                    </datalist>
                </div>

                <div>
                    <label htmlFor="propertyLimit">Property Limit In:</label>
                    <input
                        list="PropertyLimitList"
                        name='propertyLimit'
                        id='propertyLimit'
                        value={formData.propertyLimit || formData.PropertyLimit || ''}
                        onChange={handleChange}
                    />
                    <datalist id="PropertyLimitList">
                        <option value="GRAM PANCHAYAT" />
                        <option value="MUNICIPLE CORPORATION" />
                    </datalist>
                </div>

                <div>
                    <label htmlFor='sellerName'>Name Of The Seller :</label>
                    <input
                        type='text'
                        name='sellerName'
                        id='sellerName'
                        value={formData.sellerName || formData.SellerName || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <span>7</span>
                    <label htmlFor='documentsProvided'>Title Type :</label>
                    <input
                        type='text'
                        name='documentsProvided'
                        id='documentsProvided'
                        value={formData.documentsProvided || formData.DocumentsProvided || ''}
                        onChange={handleChange}
                    />
                </div>
            </>
        )}

        {/* PAGE 2: Basic Details */}
        {currentPage === 2 && (
            <>
                <div>
                    <span>8</span>
                    <lable>Property Address (Document)</lable>
                </div>

                <div>
                    <label htmlFor='flatPlotNumber'>Flat / Plot / Khasara Number*:</label>
                    <input
                        type='text'
                        name='flatPlotNumber'
                        id='flatPlotNumber'
                        value={formData.flatPlotNumber || formData.FlatPlotNumber || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <label htmlFor='addressAsPerTRF'>Address Line 1*</label>
                    <input
                        type='text'
                        name='addressAsPerTRF'
                        id='addressAsPerTRF'
                        value={formData.addressAsPerTRF || formData.AddressAsPerTRF || ''}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <label htmlFor='addressLine2'>Address Line 1*</label>
                    <input
                        type='text'
                        name='addressLine2'
                        id='addressLine2'
                        value={formData.addressLine2 || formData.AddressLine2 || ''}
                        onChange={handleChange}
                    />
                </div>

<div>
    <label htmlFor='subLocality'>Taluka / Tehsil / Municipality* :</label>
    <input
        list="Sub-Locality"
        name='subLocality'
        id='subLocality'
        value={formData.subLocality || formData.SubLocality || ''}
        onChange={handleChange}
    />
    <datalist id="Sub-Locality">
        <option value="Nashik" />
        <option value="Niphad" />
        <option value="Sinner" />
        <option value="Yeola" />
        <option value="Dindori" />
        <option value="Igatpuri" />
        <option value="Chandwad" />
        <option value="Tribakeshwar" />
    </datalist>
</div>

<div>
    <label htmlFor="mainLocality">City*:</label>
    <input
        list="Locality"
        name='mainLocality'
        id='mainLocality'
        value={formData.mainLocality || formData.MainLocality || ''}
        onChange={handleChange}
    />
    <datalist id="Locality">
        <option value="Nashik" />
    </datalist>
</div>

<div>
    <label htmlFor="villageField">Village*</label>
    <input
        list="VillageFieldList"
        name='villageField'
        id='villageField'
        value={formData.villageField || formData.VillageField || ''}
        onChange={handleChange}
    />
    <datalist id="VillageFieldList">
        <option value="GRAM PANCHAYAT" />
        <option value="MUNICIPLE CORPORATION" />
    </datalist>
</div>

<div>
    <label htmlFor="districtField">District*:</label>
    <input
        list="DistrictList"
        name='districtField'
        id='districtField'
        value={formData.districtField || formData.DistrictField || ''}
        onChange={handleChange}
    />
    <datalist id="DistrictList">
        <option value="Nashik" />
    </datalist>
</div>

<div>
    <span>9</span>
    <label htmlFor='addressAsPerActualSite'>Property Adreaa (Actual) :</label>
    <input
        type='text'
        name='addressAsPerActualSite'
        id='addressAsPerActualSite'
        value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ''}
        onChange={handleChange}
    />
</div>

<div>
    <span>10</span>
    <span>CORDINATES (TECHNICAL VISITOR)</span>
</div>

<div>
    <label htmlFor='Latitude'>Latitude :</label>
    <input
        type='text'
        name='Latitude'
        id='Latitude'
        value={formData.Latitude || formData.latitude || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='Longitude'>Longitude :</label>
    <input
        type='text'
        name='Longitude'
        id='Longitude'
        value={formData.Longitude || formData.longitude || ''}
        onChange={handleChange}
    />
</div>

<div>
    <span>11</span>
    <label htmlFor='distNearestSewaBranch'>DIST. NEAREST SEWA BRANCH (KM) :</label>
    <input
        type='text'
        name='distNearestSewaBranch'
        id='distNearestSewaBranch'
        value={formData.distNearestSewaBranch || formData.DistNearestSewaBranch || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='cityTier'>CITY TIER (1,2,3) :</label>
    <input
        type='text'
        name='cityTier'
        id='cityTier'
        value={formData.cityTier || formData.CityTier || ''}
        onChange={handleChange}
    />
</div>

<div>
    <span>12</span>
    <label htmlFor='OccupationStatus'>Occupation Status :</label>
    <input
        list="Occupation Status"
        name='OccupationStatus'
        id='OccupationStatus'
        value={formData.OccupationStatus || formData.occupationStatus || ''}
        onChange={handleChange}
    />
    <datalist id='Occupation Status'>
        <option value='Self' />
        <option value='Ranted' />
        <option value='Vacant' />
        <option value='Under-Construction' />
    </datalist>
</div>

<div>
    <span>13</span>
    <span>NAME OF PERSON MET AT THE TIME OF INSPECTION & RELATION WITH THE BORROWER/PROPERTY OWNER</span>
</div>

<div>
    <label htmlFor='personMetAtSiteName'>NAME AND CONTACT NO.:</label>
    <input
        type='text'
        name='personMetAtSiteName'
        id='personMetAtSiteName'
        value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='contactNoForPersonMet'>RELATION :</label>
    <input
        type='text'
        name='contactNoForPersonMet'
        id='contactNoForPersonMet'
        value={formData.contactNoForPersonMet || formData.ContactNoForPersonMet || ''}
        onChange={handleChange}
    />
</div>

<div>
    <span>14</span>
    <label htmlFor="nameOfvaluationAgency">IDENTIFIER DOCUMENT(IDENTIFIER NO. I.E., ELECTRICITY METER NO.) :</label>
    <input
        list="Name of valuation Agency"
        name='nameOfvaluationAgency'
        id='nameOfvaluationAgency'
        value={formData.nameOfvaluationAgency || formData.NameOfvaluationAgency || ''}
        onChange={handleChange}
    />
    <datalist id="Name of valuation Agency">
        <option value="Available"> Available</option>
        <option value="Not Available"> Not Available</option>
    </datalist>
</div>

        <div>
            <label htmlFor='NearestLandmark'>POPULAR LAND MARKS :</label>
            <input
                type='text'
                name='NearestLandmark'
                id='NearestLandmark'
                value={formData.NearestLandmark || formData.nearestLandmark || ''}
                onChange={handleChange}
            />
        </div>

        <div>

            <lable>HABITATION & VICINITY (SURROUNDING AREA )</lable>
        </div>

        <div>
            <label htmlFor='habitationPercentage'>HABITATION IN PERCENTAGE :</label>
            <input
                type='text'
                name='habitationPercentage'
                id='habitationPercentage'
                value={formData.habitationPercentage || formData.HabitationPercentage || ''}
                onChange={handleChange}
            />
        </div>

        <div>
            <label htmlFor='DistanceFromRailwayStation'>A. NEAREST RAILWAY STATION WITH KM:</label>
            <input
                type='text'
                name='DistanceFromRailwayStation'
                id='DistanceFromRailwayStation'
                value={formData.DistanceFromRailwayStation || formData.distanceFromRailwayStation || ''}
                onChange={handleChange}
            />
        </div>

        <div>
            <label htmlFor='DistanceFromBusStop'>B. NEAREST BUS STOP WITH KM:</label>
            <input
                type='text'
                name='DistanceFromBusStop'
                id='DistanceFromBusStop'
                value={formData.DistanceFromBusStop || formData.distanceFromBusStop || ''}
                onChange={handleChange}
            />
        </div>

        <div>
            <label htmlFor='nearestHospitalKm'>C. NEAREST HOSPITAL WITH KM</label>
            <input
                type='text'
                name='nearestHospitalKm'
                id='nearestHospitalKm'
                value={formData.nearestHospitalKm || formData.NearestHospitalKm || ''}
                onChange={handleChange}
            />
        </div>

        <div>
            <label htmlFor='nearestAirportKm'>D. NEAREST AIRPORT WITH KM</label>
            <input
                type='text'
                name='nearestAirportKm'
                id='nearestAirportKm'
                value={formData.nearestAirportKm || formData.NearestAirportKm || ''}
                onChange={handleChange}
            />
        </div>

<div>
    <label htmlFor="PropertyUsage">Property Usage :</label>
    <input
        list="PropertyUsageList"
        name='PropertyUsage'
        id='PropertyUsage'
        value={formData.PropertyUsage || formData.propertyUsage || ''}
        onChange={handleChange}
    />
    <datalist id="PropertyUsageList">
        <option value="Residential">Residential</option>
        <option value="Plot">Plot</option>
        <option value="Commercial">Commercial</option>
        <option value="MIXED USE">MIXED USE</option>
    </datalist>
</div>

<div>
    <label htmlFor="TypeOfStructure">Type of Structure :</label>
    <input
        list="Type of Structure"
        name='TypeOfStructure'
        id='TypeOfStructure'
        value={formData.TypeOfStructure || formData.typeOfStructure || ''}
        onChange={handleChange}
    />
    <datalist id="Type of Structure">
        <option value="RCC" />
        <option value="Load Bearing" />
        <option value="RCC AND LOAD BEARING" />
    </datalist>
</div>

<div>
    <label htmlFor='flatsOnEachFloor'>FLATS (ON EACH FLOOR ) :</label>
    <input
        type='text'
        name='flatsOnEachFloor'
        id='flatsOnEachFloor'
        value={formData.flatsOnEachFloor || formData.FlatsOnEachFloor || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='liftsInEachWing'>LIFTS (IN EACH WINGS):</label>
    <input
        type='text'
        name='liftsInEachWing'
        id='liftsInEachWing'
        value={formData.liftsInEachWing || formData.LiftsInEachWing || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor="TypeOfStructure2">CONSTRUCTION TYPE :</label>
    <input
        list="ConstructionTypeList"
        name='TypeOfStructure2'
        id='TypeOfStructure2'
        value={formData.TypeOfStructure2 || formData.typeOfStructure2 || ''}
        onChange={handleChange}
    />
    <datalist id="ConstructionTypeList">
        <option value="PAKKA" />
        <option value="KACCHA TO PAKKA" />
        <option value="KACCHA" />
    </datalist>
</div>
            </>
        )}

        {/* PAGE 3: Boundaries */}
        {currentPage === 3 && (
            <>
        <div>
            <lable> DIMENSION DETAILS</lable>
        </div>

        <div>
            <lable>DOCUMENT (FEET/MTR):</lable>
        </div>
        <div>
            <lable>East</lable>
            <input
                type="text"
                name='LegalAreaEast'
                id='LegalAreaEast'
                value={formData.LegalAreaEast || formData.legalAreaEast || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>
        <div>
            <lable>West</lable>
            <input
                type="text"
                name='LegalAreaWest'
                id='LegalAreaWest'
                value={formData.LegalAreaWest || formData.legalAreaWest || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>
        <div>
            <lable>North</lable>
            <input
                type="text"
                name='LegalAreaNorth'
                id='LegalAreaNorth'
                value={formData.LegalAreaNorth || formData.legalAreaNorth || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>
        <div>
            <lable>South</lable>
            <input
                type="text"
                name='LegalAreaSouth'
                id='LegalAreaSouth'
                value={formData.LegalAreaSouth || formData.legalAreaSouth || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>

        <div>
            <lable>ACTUAL (FEET/MTR):</lable>
        </div>
        <div>
            <lable>East</lable>
            <input
                type="text"
                name='ActualAreaEast'
                id='ActualAreaEast'
                value={formData.ActualAreaEast || formData.actualAreaEast || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>
        <div>
            <lable>West</lable>
            <input
                type="text"
                name='ActualAreaWest'
                id='ActualAreaWest'
                value={formData.ActualAreaWest || formData.actualAreaWest || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>
        <div>
            <lable>North</lable>
            <input
                type="text"
                name='ActualAreaNorth'
                id='ActualAreaNorth'
                value={formData.ActualAreaNorth || formData.actualAreaNorth || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>
        <div>
            <lable>South</lable>
            <input
                type="text"
                name='ActualAreaSouth'
                id='ActualAreaSouth'
                value={formData.ActualAreaSouth || formData.actualAreaSouth || ''}
                placeholder=''
                className={styles.input}
                onChange={handleChange}
            />
        </div>

  <div>
    <span>18</span>
    <lable> BOUNDARY-DETAILS </lable>
</div>

<div>
    <lable> DOCUMENT: </lable>
</div>
<div>
    <lable>East</lable>
    <input
        type="text"
        name="docBoundaryEast"
        id="docBoundaryEast"
        placeholder=''
        className={styles.input}
        value={formData.docBoundaryEast || formData.DocBoundaryEast || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>West</lable>
    <input
        type="text"
        name="docBoundaryWest"
        id="docBoundaryWest"
        placeholder=''
        className={styles.input}
        value={formData.docBoundaryWest || formData.DocBoundaryWest || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>North</lable>
    <input
        type="text"
        name="docBoundaryNorth"
        id="docBoundaryNorth"
        placeholder=''
        className={styles.input}
        value={formData.docBoundaryNorth || formData.DocBoundaryNorth || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>South</lable>
    <input
        type="text"
        name="docBoundarySouth"
        id="docBoundarySouth"
        placeholder=''
        className={styles.input}
        value={formData.docBoundarySouth || formData.DocBoundarySouth || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>Actual:</lable>
</div>
<div>
    <lable>East</lable>
    <input
        type="text"
        name="actualBoundaryEast"
        id="actualBoundaryEast"
        placeholder=''
        className={styles.input}
        value={formData.actualBoundaryEast || formData.ActualBoundaryEast || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>West</lable>
    <input
        type="text"
        name="actualBoundaryWest"
        id="actualBoundaryWest"
        placeholder=''
        className={styles.input}
        value={formData.actualBoundaryWest || formData.ActualBoundaryWest || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>North</lable>
    <input
        type="text"
        name="actualBoundaryNorth"
        id="actualBoundaryNorth"
        placeholder=''
        className={styles.input}
        value={formData.actualBoundaryNorth || formData.ActualBoundaryNorth || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>South</lable>
    <input
        type="text"
        name="actualBoundarySouth"
        id="actualBoundarySouth"
        placeholder=''
        className={styles.input}
        value={formData.actualBoundarySouth || formData.ActualBoundarySouth || ''}
        onChange={handleChange}
    />
</div>
            </>
        )}

        {/* PAGE 4: Area & Accommodation Details */}
        {currentPage === 4 && (
            <>
<div>
    <span>20</span>
    <lable>CURRENT FAIR MARKET VALUE & AREA DETAILS OF PROPERTY</lable>
</div>
                       
<div>

    <lable> INDIVIDUAL PROPERTY DETAILS (IN SQ. FT. ONLY)</lable>
</div>


<div>
    <lable> DOCUMENT AREA LAND (SQ. FT.)</lable>
    <input
        type="text"
        name='landDocArea'
        id='landDocArea'
        value={formData.landDocArea || formData.LandDocArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>ACTUAL SITE AREA LAND (SQ. FT.)</lable>
    <input
        type="text"
        name='landActualArea'
        id='landActualArea'
        value={formData.landActualArea || formData.LandActualArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>PERMISSIBLE AREA LAND (SQ. FT.)</lable>
    <input
        type="text"
        name='landPermissibleArea'
        id='landPermissibleArea'
        value={formData.landPermissibleArea || formData.LandPermissibleArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>CARPET AREA LAND (SQ. FT.)</lable>
    <input
        type="text"
        name='landCarpetArea'
        id='landCarpetArea'
        value={formData.landCarpetArea || formData.LandCarpetArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>AREA OPTED (A)</lable>
    <input
        type="text"
        name='landAreaOpted'
        id='landAreaOpted'
        value={formData.landAreaOpted || formData.LandAreaOpted || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name='landMarketRate'
        id='landMarketRate'
        value={formData.landMarketRate || formData.LandMarketRate || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name='landTotalValue'
        id='landTotalValue'
        readOnly
        value={formData.landTotalValue || formData.LandTotalValue || ''}
        className={styles.input}
    />
</div>

<div>
    <label htmlFor="NoOfFloors">No.of Floors in the Building :</label>
    <input
        list='NoOfFloorsList'
        name='NoOfFloors'
        id='NoOfFloors'
        value={formData.NoOfFloors || formData.noOfFloors || ''}
        onChange={handleChange}
    />
    <datalist id="NoOfFloorsList">
        <option value="Ground + one">Ground + one</option>
        <option value="Ground + two">Ground + two</option>
        <option value="Ground + Three">Ground + Three</option>
    </datalist>
</div>

<div>
    <lable>BUA ((SQ FT) Ground Floor)</lable>
</div>
<div>
    <lable>DOCUMENT AREA BUA ((SQ FT) Ground Floor)</lable>
    <input
        type="text"
        name='buaGFDocArea'
        id='buaGFDocArea'
        value={formData.buaGFDocArea || formData.BuaGFDocArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>ACTUAL SITE AREA BUA ((SQ FT) Ground Floor)</lable>
    <input
        type="text"
        name='buaGFActualArea'
        id='buaGFActualArea'
        value={formData.buaGFActualArea || formData.BuaGFActualArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>PERMISSIBLE AREA BUA ((SQ FT) Ground Floor)</lable>
    <input
        type="text"
        name='buaGFPermissibleArea'
        id='buaGFPermissibleArea'
        value={formData.buaGFPermissibleArea || formData.BuaGFPermissibleArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>CARPET AREA BUA ((SQ FT) Ground Floor)</lable>
    <input
        type="text"
        name='buaGFCarpetArea'
        id='buaGFCarpetArea'
        value={formData.buaGFCarpetArea || formData.BuaGFCarpetArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>AREA OPTED (A)</lable>
    <input
        type="text"
        name='buaGFAreaOpted'
        id='buaGFAreaOpted'
        value={formData.buaGFAreaOpted || formData.BuaGFAreaOpted || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name='buaGFMarketRate'
        id='buaGFMarketRate'
        value={formData.buaGFMarketRate || formData.BuaGFMarketRate || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name='buaGFTotalValue'
        id='buaGFTotalValue'
        readOnly
        value={formData.buaGFTotalValue || formData.BuaGFTotalValue || ''}
        className={styles.input}
    />
</div>

<div>
    <lable>BUA (SQ FT) First FLOOR</lable>
</div>
<div>
    <lable>DOCUMENT AREA BUA (SQ FT) First FLOOR</lable>
    <input
        type="text"
        name='buaFFDocArea'
        id='buaFFDocArea'
        value={formData.buaFFDocArea || formData.BuaFFDocArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>ACTUAL SITE AREA BUA (SQ FT) First FLOOR</lable>
    <input
        type="text"
        name='buaFFActualArea'
        id='buaFFActualArea'
        value={formData.buaFFActualArea || formData.BuaFFActualArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>PERMISSIBLE AREA BUA (SQ FT) First FLOOR</lable>
    <input
        type="text"
        name='buaFFPermissibleArea'
        id='buaFFPermissibleArea'
        value={formData.buaFFPermissibleArea || formData.BuaFFPermissibleArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>CARPET AREA BUA (SQ FT) First FLOOR</lable>
    <input
        type="text"
        name='buaFFCarpetArea'
        id='buaFFCarpetArea'
        value={formData.buaFFCarpetArea || formData.BuaFFCarpetArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>AREA OPTED (A)</lable>
    <input
        type="text"
        name='buaFFAreaOpted'
        id='buaFFAreaOpted'
        value={formData.buaFFAreaOpted || formData.BuaFFAreaOpted || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name='buaFFMarketRate'
        id='buaFFMarketRate'
        value={formData.buaFFMarketRate || formData.BuaFFMarketRate || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name='buaFFTotalValue'
        id='buaFFTotalValue'
        readOnly
        value={formData.buaFFTotalValue || formData.BuaFFTotalValue || ''}
        className={styles.input}
    />
</div>

<div>
    <lable>BUA (SQ FT) 2 ND FLOOR</lable>
</div>
<div>
    <lable>DOCUMENT AREA BUA (SQ FT) 2 ND FLOOR</lable>
    <input
        type="text"
        name='bua2ndDocArea'
        id='bua2ndDocArea'
        value={formData.bua2ndDocArea || formData.Bua2ndDocArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>ACTUAL SITE AREA BUA (SQ FT) 2 ND FLOOR</lable>
    <input
        type="text"
        name='bua2ndActualArea'
        id='bua2ndActualArea'
        value={formData.bua2ndActualArea || formData.Bua2ndActualArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>PERMISSIBLE AREA BUA (SQ FT) 2 ND FLOOR</lable>
    <input
        type="text"
        name='bua2ndPermissibleArea'
        id='bua2ndPermissibleArea'
        value={formData.bua2ndPermissibleArea || formData.Bua2ndPermissibleArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>CARPET AREA BUA (SQ FT) 2 ND FLOOR</lable>
    <input
        type="text"
        name='bua2ndCarpetArea'
        id='bua2ndCarpetArea'
        value={formData.bua2ndCarpetArea || formData.Bua2ndCarpetArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>AREA OPTED (A)</lable>
    <input
        type="text"
        name='bua2ndAreaOpted'
        id='bua2ndAreaOpted'
        value={formData.bua2ndAreaOpted || formData.Bua2ndAreaOpted || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name='bua2ndMarketRate'
        id='bua2ndMarketRate'
        value={formData.bua2ndMarketRate || formData.Bua2ndMarketRate || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name='bua2ndTotalValue'
        id='bua2ndTotalValue'
        readOnly
        value={formData.bua2ndTotalValue || formData.Bua2ndTotalValue || ''}
        className={styles.input}
    />
</div>

<div>
    <lable>BUA (SQ FT) 3RD FLOOR</lable>
</div>
<div>
    <lable>DOCUMENT AREA BUA (SQ FT) 3RD FLOOR</lable>
    <input
        type="text"
        name='bua3rdDocArea'
        id='bua3rdDocArea'
        value={formData.bua3rdDocArea || formData.Bua3rdDocArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>ACTUAL SITE AREA BUA (SQ FT) 3RD FLOOR</lable>
    <input
        type="text"
        name='bua3rdActualArea'
        id='bua3rdActualArea'
        value={formData.bua3rdActualArea || formData.Bua3rdActualArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>PERMISSIBLE AREA BUA (SQ FT) 3RD FLOOR</lable>
    <input
        type="text"
        name='bua3rdPermissibleArea'
        id='bua3rdPermissibleArea'
        value={formData.bua3rdPermissibleArea || formData.Bua3rdPermissibleArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>CARPET AREA BUA (SQ FT) 3RD FLOOR</lable>
    <input
        type="text"
        name='bua3rdCarpetArea'
        id='bua3rdCarpetArea'
        value={formData.bua3rdCarpetArea || formData.Bua3rdCarpetArea || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>AREA OPTED (A)</lable>
    <input
        type="text"
        name='bua3rdAreaOpted'
        id='bua3rdAreaOpted'
        value={formData.bua3rdAreaOpted || formData.Bua3rdAreaOpted || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name='bua3rdMarketRate'
        id='bua3rdMarketRate'
        value={formData.bua3rdMarketRate || formData.Bua3rdMarketRate || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name='bua3rdTotalValue'
        id='bua3rdTotalValue'
        readOnly
        value={formData.bua3rdTotalValue || formData.Bua3rdTotalValue || ''}
        className={styles.input}
    />
</div>

<div>
    <lable>TOTAL AREA</lable>
</div>
<div>
    <lable>DOCUMENT AREA</lable>
    <input
        type="text"
        name='totalDocArea'
        id='totalDocArea'
        readOnly
        value={formData.totalDocArea || formData.TotalDocArea || ''}
        className={styles.input}
    />
</div>
<div>
    <lable>ACTUAL SITE AREA</lable>
    <input
        type="text"
        name='totalActualArea'
        id='totalActualArea'
        readOnly
        value={formData.totalActualArea || formData.TotalActualArea || ''}
        className={styles.input}
    />
</div>
<div>
    <lable>PERMISSIBLE AREA</lable>
    <input
        type="text"
        name='totalPermissibleArea'
        id='totalPermissibleArea'
        readOnly
        value={formData.totalPermissibleArea || formData.TotalPermissibleArea || ''}
        className={styles.input}
    />
</div>
<div>
    <lable>CARPET AREA</lable>
    <input
        type="text"
        name='totalCarpetArea'
        id='totalCarpetArea'
        readOnly
        value={formData.totalCarpetArea || formData.TotalCarpetArea || ''}
        className={styles.input}
    />
</div>
<div>
    <lable>AREA OPTED (A)</lable>
    <input
        type="text"
        name='totalAreaOpted'
        id='totalAreaOpted'
        readOnly
        value={formData.totalAreaOpted || formData.TotalAreaOpted || ''}
        className={styles.input}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name='totalMarketRate'
        id='totalMarketRate'
        placeholder=''
        value={formData.totalMarketRate || formData.TotalMarketRate || ''}
        onChange={handleChange}
        className={styles.input}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name='totalAreaTotalValue'
        id='totalAreaTotalValue'
        readOnly
        value={formData.totalAreaTotalValue || formData.TotalAreaTotalValue || ''}
        className={styles.input}
    />
</div>
            </>
        )}

        {/* PAGE 5: Building Approvals & Related Documents */}
        {currentPage === 5 && (
            <>
<div>
    <label htmlFor='requestFrom'>DOCUMENTS PROVIDED:</label>
    <input
        type='text'
        name='requestFrom'
        id='requestFrom'
        value={formData.requestFrom || formData.RequestFrom || ''}
        onChange={handleChange}
    />
</div>

        <div>
            <label htmlFor='propertyAuthorizedArea'>WHETHER PROPERTY SITUATED IN AUTHORIZED/APPROVED AREA OF LOCAL AUTHORITY (YES/NO) :</label>
            <input
                list="YesNoList24"
                name='propertyAuthorizedArea'
                id='propertyAuthorizedArea'
                value={formData.propertyAuthorizedArea || formData.PropertyAuthorizedArea || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList24">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
            </div>

        <div>
            <label htmlFor='propertyVillagePanchayat'>WHETHER PROPERTY IS SITUATED AT VILLAGE / PANCHAYAT / MUNICIPAL CORPORATION AREA (YES/NO) :</label>
            <input
                list="YesNoList25"
                name='propertyVillagePanchayat'
                id='propertyVillagePanchayat'
                value={formData.propertyVillagePanchayat || formData.PropertyVillagePanchayat || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList25">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
        </div>

        <div>
            <span>26</span>
            <label htmlFor='publicRoadAvailable'>WHETHER PUBLIC ROAD TO APPROACH PROPERTY AVAILABLE (YES/NO):</label>
            <input
                list="YesNoList26"
                name='publicRoadAvailable'
                id='publicRoadAvailable'
                value={formData.publicRoadAvailable || formData.PublicRoadAvailable || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList26">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
        </div>

        <div>
            <span>27</span>
            <label htmlFor='utilitiesAvailable'>WHETHER ELECTRICITY, DRINKING WATER & DRAINAGE SYSTEM AVAILABLE IN THE VICINITY (YES/NO):</label>
            <input
                list="YesNoList27"
                name='utilitiesAvailable'
                id='utilitiesAvailable'
                value={formData.utilitiesAvailable || formData.UtilitiesAvailable || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList27">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
        </div>

        <div>
            <span>28</span>
            <label htmlFor='propertyNegativeArea'>WHETHER PROPERTY SITUATED IN NEGATIVE AREA (YES/NO):</label>
            <input
                list="YesNoList28"
                name='propertyNegativeArea'
                id='propertyNegativeArea'
                value={formData.propertyNegativeArea || formData.PropertyNegativeArea || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList28">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
        </div>

        <div>
            <span>29</span>
            <label htmlFor='waterMarkDamage'>WATER MARK DAMAGE (MAJOR DAMAGE FOR FULL DEED & CONTENTS ARE ILLEGIBLE)* (YES/NO):</label>
            <input
                list="YesNoList29"
                name='waterMarkDamage'
                id='waterMarkDamage'
                value={formData.waterMarkDamage || formData.WaterMarkDamage || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList29">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
        </div>

        <div>
            <span>30</span>
            <label htmlFor='restrictedAccess'>RESTRICTED ACCESS/ LAND LOCKED*:</label>
            <input
                list="YesNoList30"
                name='restrictedAccess'
                id='restrictedAccess'
                value={formData.restrictedAccess || formData.RestrictedAccess || ''}
                onChange={handleChange}
            />
            <datalist id="YesNoList30">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </datalist>
        </div>

        <div>
            <span>32</span>
            <lable>ADDITIONAL PROPERTY DETAILS</lable>
        </div>

        <div>
            <label htmlFor='propertyClassification'>PROPERTY CLASSIFICATION</label>
            <input
                list="PropertyClassificationList"
                name='propertyClassification'
                id='propertyClassification'
                value={formData.propertyClassification || formData.PropertyClassification || ''}
                onChange={handleChange}
            />
            <datalist id="PropertyClassificationList">
                <option value="Free Hold" />
                <option value="Lease Holding" />
            </datalist>
        </div>

        <div>
            <label htmlFor='widthOfApproachRoad'>WIDTH OF APPROACH ROAD IN FEET</label>
            <input
                list="WidthOfApproachRoadList"
                name='widthOfApproachRoad'
                id='widthOfApproachRoad'
                value={formData.widthOfApproachRoad || formData.WidthOfApproachRoad || ''}
                onChange={handleChange}
            />
            <datalist id="WidthOfApproachRoadList">
                <option value="URBAN" />
                <option value="SEMI URBAN" />
                <option value="RURAL" />
                <option value="METRO" />
            </datalist>
        </div>

               <div>
            <label htmlFor='typeOfProperty'>PROPERTY TYPE </label>
            <input
                list="TypeofProperty"
                name='typeOfProperty'
                id='typeOfProperty'
                value={formData.typeOfProperty || formData.TypeOfProperty || ''}
                onChange={handleChange}
            />
            <datalist id='TypeofProperty'>
                <option value="Flat" />
                <option value="Row House" />
                <option value="FLOOR" />
                <option value="Shop" />
                <option value="INDEPENDANT HOUSE" />
                <option value="Office" />
                <option value="FACTORY" />
                <option value="Plot" />
                <option value="VILLA" />
            </datalist>
        </div>


<div>
    <lable>CONSTRUCTION AREA ON LAND (%)</lable>
    <input
        type="text"
        name="constructionAreaPercent"
        id="constructionAreaPercent"
        placeholder=''
        className={styles.input}
        value={formData.constructionAreaPercent || formData.ConstructionAreaPercent || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PLOT COVERAGE %</lable>
    <input
        type="text"
        name="plotCoveragePercent"
        id="plotCoveragePercent"
        placeholder=''
        className={styles.input}
        value={formData.plotCoveragePercent || formData.PlotCoveragePercent || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO ENCROACHMENT ON PRIVATE LAND</lable>
    <input
        list="YesNoListEP"
        name='proximityEncroachmentPrivate'
        id='proximityEncroachmentPrivate'
        value={formData.proximityEncroachmentPrivate || formData.ProximityEncroachmentPrivate || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListEP">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>ENCROACHMENT ON PRIVATE LAND(%)</lable>
    <input
        type="text"
        name="encroachmentPrivatePercent"
        id="encroachmentPrivatePercent"
        placeholder=''
        className={styles.input}
        value={formData.encroachmentPrivatePercent || formData.EncroachmentPrivatePercent || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO ENCROACHMENT ON PUBLIC LAND</lable>
    <input
        list="YesNoListEPub"
        name='proximityEncroachmentPublic'
        id='proximityEncroachmentPublic'
        value={formData.proximityEncroachmentPublic || formData.ProximityEncroachmentPublic || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListEPub">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>ENCROACHMENT ON PUBLIC LAND(%)</lable>
    <input
        type="text"
        name="encroachmentPublicPercent"
        id="encroachmentPublicPercent"
        placeholder=''
        className={styles.input}
        value={formData.encroachmentPublicPercent || formData.EncroachmentPublicPercent || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO MISMATCH IN LAND AREA</lable>
    <input
        list="YesNoListML"
        name='proximityMismatchLand'
        id='proximityMismatchLand'
        value={formData.proximityMismatchLand || formData.ProximityMismatchLand || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListML">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>MISMATCH IN LAND AREA(%)</lable>
    <input
        type="text"
        name="mismatchLandPercent"
        id="mismatchLandPercent"
        placeholder=''
        className={styles.input}
        value={formData.mismatchLandPercent || formData.MismatchLandPercent || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO STATE HIGHWAY / NATIONAL HIGHWAY</lable>
    <input
        list="YesNoListSH"
        name='proximityStateHighway'
        id='proximityStateHighway'
        value={formData.proximityStateHighway || formData.ProximityStateHighway || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListSH">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>DISTANCE BETWEEN PROPERTY & STATE HIGHWAY/NATIONAL HIGHWAY (METER)</lable>
    <input
        type="text"
        name="distanceStateHighwayMeter"
        id="distanceStateHighwayMeter"
        placeholder=''
        className={styles.input}
        value={formData.distanceStateHighwayMeter || formData.DistanceStateHighwayMeter || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO RIVER</lable>
    <input
        list="YesNoListRV"
        name='proximityRiver'
        id='proximityRiver'
        value={formData.proximityRiver || formData.ProximityRiver || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListRV">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>DISTANCE BETWEEN PROPERTY & RIVER (METER)</lable>
    <input
        type="text"
        name="distanceRiverMeter"
        id="distanceRiverMeter"
        placeholder=''
        className={styles.input}
        value={formData.distanceRiverMeter || formData.DistanceRiverMeter || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO RAILWAY LINE</lable>
    <input
        list="YesNoListRL"
        name='proximityRailwayLine'
        id='proximityRailwayLine'
        value={formData.proximityRailwayLine || formData.ProximityRailwayLine || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListRL">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>DISTANCE BETWEEN PROPERTY & RAILWAY LINE (METER)</lable>
    <input
        type="text"
        name="distanceRailwayLineMeter"
        id="distanceRailwayLineMeter"
        placeholder=''
        className={styles.input}
        value={formData.distanceRailwayLineMeter || formData.DistanceRailwayLineMeter || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO HIGH TENSION WIRE PASSING OVER COLLATERAL</lable>
    <input
        list="YesNoListHT"
        name='proximityHighTensionWire'
        id='proximityHighTensionWire'
        value={formData.proximityHighTensionWire || formData.ProximityHighTensionWire || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListHT">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>HIGH TENSION WIRE PASSING OVER COLLATERAL (METER)</lable>
    <input
        type="text"
        name="distanceHighTensionWireMeter"
        id="distanceHighTensionWireMeter"
        placeholder=''
        className={styles.input}
        value={formData.distanceHighTensionWireMeter || formData.DistanceHighTensionWireMeter || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROXIMITY TO POND / LAKE</lable>
    <input
        list="YesNoListPL"
        name='proximityPondLake'
        id='proximityPondLake'
        value={formData.proximityPondLake || formData.ProximityPondLake || ''}
        onChange={handleChange}
    />
    <datalist id="YesNoListPL">
        <option value="Yes">Yes</option>
        <option value="No">No</option>
    </datalist>
</div>

<div>
    <lable>DISTANCE BETWEEN PROPERTY & POND / LAKE (METER)</lable>
    <input
        type="text"
        name="distancePondLakeMeter"
        id="distancePondLakeMeter"
        placeholder=''
        className={styles.input}
        value={formData.distancePondLakeMeter || formData.DistancePondLakeMeter || ''}
        onChange={handleChange}
    />
</div>
            </>
        )}

        {/* PAGE 6: Property Valuation */}
        {currentPage === 6 && (
            <>
<div>
    <label htmlFor='TotalFairMarketValues'>TOTAL/REALIZABLE VALUE (AT PRESENT) :</label>
    <input
        type='text'
        readOnly
        name='TotalFairMarketValues'
        id='TotalFairMarketValues'
        value={formData.TotalFairMarketValues || formData.totalFairMarketValues || ''}
    />
</div>

<div>
    <label htmlFor='TotalForcedDistressedValue'>DISTRESS VALUE:</label>
    <input
        type='text'
        readOnly
        name='TotalForcedDistressedValue'
        id='TotalForcedDistressedValue'
        value={formData.TotalForcedDistressedValue || formData.totalForcedDistressedValue || ''}
    />
</div>

<div>
    <label htmlFor='completeInsurableValue'>COMPLETE INSURABLE VALUE:</label>
    <input
        type="text"
        name='completeInsurableValue'
        id='completeInsurableValue'
        readOnly
        value={formData.completeInsurableValue || formData.CompleteInsurableValue || formData.totalAreaTotalValue || formData.TotalAreaTotalValue || ''}
        className={styles.input}
    />
</div>

<div>
    <label htmlFor='proposedEstimateValue'>PROPOSED ESTIMATE VALUE :</label>
    <input
        type='text'
        name='proposedEstimateValue'
        id='proposedEstimateValue'
        value={formData.proposedEstimateValue || formData.ProposedEstimateValue || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='totalFutureValue'>TOTAL FUTURE VALUE (AFTER COMPLETION)</label>
    <input
        type='text'
        readOnly
        name='totalFutureValue'
        id='totalFutureValue'
        value={formData.totalFutureValue || formData.TotalFutureValue || ''}
    />
</div>

<div>
    <label htmlFor="marketabilityOfProperty">MARKETABILITY OF PROPERTY (GOOD/AVERAGE) :</label>
    <input
        list="MarketabilityList"
        name='marketabilityOfProperty'
        id='marketabilityOfProperty'
        value={formData.marketabilityOfProperty || formData.MarketabilityOfProperty || ''}
        onChange={handleChange}
    />
    <datalist id="MarketabilityList">
        <option value="Average">Average</option>
        <option value="Good">Good</option>
    </datalist>
</div>
            </>
        )}

        {/* PAGE 7: Valuation of flat/shop/office/industrial/other unit */}
        {currentPage === 7 && (
            <>
<div>
    <span>22</span>
    <lable>APARTMENT DETAILS</lable>
</div>

<div>
    <lable>SPECIFY FLOOR(1ST ,2ND,…)</lable>
</div>
<div>
    <lable>CARPET AREA</lable>
    <input
        type="text"
        name="aptCarpetArea"
        id="aptCarpetArea"
        placeholder=''
        className={styles.input}
        value={formData.aptCarpetArea || formData.AptCarpetArea || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>BUILT- UP AREA</lable>
    <input
        type="text"
        name="aptBuiltUpArea"
        id="aptBuiltUpArea"
        placeholder=''
        className={styles.input}
        value={formData.aptBuiltUpArea || formData.AptBuiltUpArea || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>SUPER BUILT-UP AREA (A)</lable>
    <input
        type="text"
        name="aptSuperBuiltUpArea"
        id="aptSuperBuiltUpArea"
        placeholder=''
        className={styles.input}
        value={formData.aptSuperBuiltUpArea || formData.AptSuperBuiltUpArea || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>MARKET RATE (B)</lable>
    <input
        type="text"
        name="aptMarketRate"
        id="aptMarketRate"
        placeholder=''
        className={styles.input}
        value={formData.aptMarketRate || formData.AptMarketRate || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>TOTAL VALUE (A*B)</lable>
    <input
        type="text"
        name="aptCalcTotalValue"
        id="aptCalcTotalValue"
        placeholder=''
        className={styles.input}
        value={formData.aptCalcTotalValue || formData.AptCalcTotalValue || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>INSURABLE VALUE</lable>
</div>
<div>
    <lable>CARPET AREA</lable>
    <input
        type="text"
        name="insurableCarpetArea"
        id="insurableCarpetArea"
        placeholder=''
        className={styles.input}
        value={formData.insurableCarpetArea || formData.InsurableCarpetArea || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>BUILT- UP AREA</lable>
    <input
        type="text"
        name="insurableBuiltUpArea"
        id="insurableBuiltUpArea"
        placeholder=''
        className={styles.input}
        value={formData.insurableBuiltUpArea || formData.InsurableBuiltUpArea || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>SUPER BUILT-UP AREA (A)</lable>
    <input
        type="text"
        name="insurableSuperBuiltUpArea"
        id="insurableSuperBuiltUpArea"
        placeholder=''
        className={styles.input}
        value={formData.insurableSuperBuiltUpArea || formData.InsurableSuperBuiltUpArea || ''}
        onChange={handleChange}
    />
</div>
<div>
    <label htmlFor='apartmentTotalValue'>TOTAL VALUE :</label>
    <input
        type='text'
        name='apartmentTotalValue'
        id='apartmentTotalValue'
        value={formData.apartmentTotalValue || formData.ApartmentTotalValue || ''}
        onChange={handleChange}
    />
</div>
            </>
        )}

        {/* PAGE 8: Stage of Construction */}
        {currentPage === 8 && (
            <>
<div>
    <label htmlFor='PercentageCompletion'>STAGE OF CONSTRUCTION :</label>
    <input
        type='text'
        name='PercentageCompletion'
        id='PercentageCompletion'
        value={formData.PercentageCompletion || formData.percentageCompletion || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='constructionProgress'>PROGRESS:</label>
    <input
        type='text'
        name='constructionProgress'
        id='constructionProgress'
        value={formData.constructionProgress || formData.ConstructionProgress || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='RecommendedConstructionValue'>COMPLETED:</label>
    <input
        type='text'
        name='RecommendedConstructionValue'
        id='RecommendedConstructionValue'
        value={formData.RecommendedConstructionValue || formData.recommendedConstructionValue || ''}
        onChange={handleChange}
    />
</div>

        <div>
            <span>33</span>
            <lable>INDIVIDUAL PROPERTY DETAILS</lable>
        </div>

        <div>
            <lable>FLOOR (PROPERTY USAGE)</lable>
            <input
                list="FloorPropertyUsageList"
                name='floorPropertyUsage'
                id='floorPropertyUsage'
                value={formData.floorPropertyUsage || formData.FloorPropertyUsage || ''}
                onChange={handleChange}
            />
            <datalist id='FloorPropertyUsageList'>
                <option value="RESIDENTIAL" />
                <option value="COMMERCIAL" />
                <option value="MIXED USE" />
            </datalist>
        </div>

        <div>
            <lable>NATURE OF CONSTRUCTION</lable>
            <input
                list="NatureOfConstructionList"
                name='natureOfConstruction'
                id='natureOfConstruction'
                value={formData.natureOfConstruction || formData.NatureOfConstruction || ''}
                onChange={handleChange}
            />
            <datalist id='NatureOfConstructionList'>
                <option value="RCC" />
                <option value="LOAD BEARING" />
                <option value="RCC AND LOAD BEARING" />
            </datalist>
        </div>

             <div>
    <lable>PROPERTY AGE (YEARS)</lable>
    <input
        type='text'
        name='PresentAge'
        id='PresentAge'
        value={formData.PresentAge || formData.presentAge || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>RESIDUAL AGE (YEARS)</lable>
    <input
        type='number'
        name='FuturePhysicalLife'
        id='FuturePhysicalLife'
        value={formData.FuturePhysicalLife || formData.futurePhysicalLife || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>CONSTRUCTION QUALITY</lable>
    <input
        list="ConstructionQualityGFList"
        name='constructionQualityGF'
        id='constructionQualityGF'
        value={formData.constructionQualityGF || formData.ConstructionQualityGF || ''}
        onChange={handleChange}
    />
    <datalist id="ConstructionQualityGFList">
        <option value="Average">Average</option>
        <option value="Poor">Fair</option>
        <option value="Good">Good</option>
        <option value="Under-Construction">Under-Construction</option>
    </datalist>
</div>

<div>
    <lable>COMPLETION STAGE (%)</lable>
    <input
        type="text"
        name="completionStageGF"
        id="completionStageGF"
        placeholder=''
        className={styles.input}
        value={formData.completionStageGF || formData.CompletionStageGF || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>F.F/S.F/TF</lable>
</div>

<div>
    <lable>NATURE OF CONSTRUCTION</lable>
    <input
        list="ConstructionTypeRowList"
        name='constructionTypeRow'
        id='constructionTypeRow'
        value={formData.constructionTypeRow || formData.ConstructionTypeRow || ''}
        onChange={handleChange}
    />
    <datalist id='ConstructionTypeRowList'>
        <option value="RCC" />
        <option value="LOAD BEARING" />
        <option value="RCC AND LOAD BEARING" />
    </datalist>
</div>

<div>
    <lable>PROPERTY AGE (YEARS)</lable>
    <input
        type='text'
        name='presentAge2'
        id='presentAge2'
        value={formData.presentAge2 || formData.PresentAge2 || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>RESIDUAL AGE (YEARS)</lable>
    <input
        type='number'
        name='futurePhysicalLife2'
        id='futurePhysicalLife2'
        value={formData.futurePhysicalLife2 || formData.FuturePhysicalLife2 || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>CONSTRUCTION QUALITY</lable>
    <input
        list="ConstructionQualityFFList"
        name='constructionQualityFF'
        id='constructionQualityFF'
        value={formData.constructionQualityFF || formData.ConstructionQualityFF || ''}
        onChange={handleChange}
    />
    <datalist id="ConstructionQualityFFList">
        <option value="Average">Average</option>
        <option value="Poor">Fair</option>
        <option value="Good">Good</option>
        <option value="Under-Construction">Under-Construction</option>
    </datalist>
</div>

<div>
    <lable>COMPLETION STAGE (%)</lable>
    <input
        type="text"
        name="completionStageFF"
        id="completionStageFF"
        placeholder=''
        className={styles.input}
        value={formData.completionStageFF || formData.CompletionStageFF || ''}
        onChange={handleChange}
    />
</div>

<div>
    <span>34</span>
    <lable>PROPERTY CONSTRUCTION DETAILS</lable>
</div>

<div>
    <label htmlFor="RoofConstruction">NATURE OF CONSTRUCTION : LOAD BEARING /RCC :</label>
    <input
        list="RoofConstructionList"
        name='RoofConstruction'
        id='RoofConstruction'
        value={formData.RoofConstruction || formData.roofConstruction || ''}
        onChange={handleChange}
    />
    <datalist id="RoofConstructionList">
        <option value="RCC" />
        <option value="Load Bearing" />
        <option value="Under-Construction" />
    </datalist>
</div>

<div>
    <label htmlFor='developmentInScheme'>DEVELOPMENT IN THE SCHEME (%) : 90-100 :</label>
    <input
        type='text'
        name='developmentInScheme'
        id='developmentInScheme'
        value={formData.developmentInScheme || formData.DevelopmentInScheme || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>PROPERTY AGE (YEARS)</lable>
    <input
        type='text'
        name='presentAge3'
        id='presentAge3'
        value={formData.presentAge3 || formData.PresentAge3 || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>RESIDUAL AGE (YEARS)</lable>
    <input
        type='number'
        name='futurePhysicalLife3'
        id='futurePhysicalLife3'
        value={formData.futurePhysicalLife3 || formData.FuturePhysicalLife3 || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>QUALITY</lable>
    <input
        list="ConstructionQualityDetailList"
        name='constructionQualityDetail'
        id='constructionQualityDetail'
        value={formData.constructionQualityDetail || formData.ConstructionQualityDetail || ''}
        onChange={handleChange}
    />
    <datalist id="ConstructionQualityDetailList">
        <option value="Average">Average</option>
        <option value="Poor">Poor</option>
        <option value="Good">Good</option>
        <option value="Under-Construction">Under-Construction</option>
    </datalist>
</div>

<div>
    <lable>DIST. NEAREST SEWA BRANCH (KM)</lable>
    <input
        type='text'
        name='branchNameId'
        id='branchNameId'
        value={formData.branchNameId || formData.BranchNameId || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>DIST. NEAREST SEWA BRANCH (KM)</lable>
    <input
        list="ConstructionStageList"
        name='constructionStageDetail'
        id='constructionStageDetail'
        value={formData.constructionStageDetail || formData.ConstructionStageDetail || ''}
        onChange={handleChange}
    />
    <datalist id='ConstructionStageList'>
        <option value="PLOT OR LAND" />
        <option value="UNDER CONSTRUCTION" />
        <option value="COMPLETED" />
    </datalist>
</div>
            </>
        )}

        {/* PAGE 9: Reference Rate Details */}
        {currentPage === 9 && (
            <>
<div>
    <span>34</span>
    <lable>REFERENCE RATE DETAILS</lable>
</div>

<div>
    <label htmlFor='localReferrerName'>LOCAL REFERRER NAME:</label>
    <input
        type='text'
        name='localReferrerName'
        id='localReferrerName'
        value={formData.localReferrerName || formData.LocalReferrerName || ''}
        onChange={handleChange}
    />
</div>
              
                           
<div>
    <label htmlFor='localReferrerNo'>LOCAL REFERRER NO.:</label>
    <input
        type='text'
        name='localReferrerNo'
        id='localReferrerNo'
        value={formData.localReferrerNo || formData.LocalReferrerNo || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='technicalValuerRate'>TECHNICAL VALUER RATE:</label>
    <input
        type='text'
        name='technicalValuerRate'
        id='technicalValuerRate'
        value={formData.technicalValuerRate || formData.TechnicalValuerRate || ''}
        onChange={handleChange}
    />
</div>

<div>
    <label htmlFor='localReferrerRate'>LOCAL REFERRER RATE:</label>
    <input
        type='text'
        name='localReferrerRate'
        id='localReferrerRate'
        value={formData.localReferrerRate || formData.LocalReferrerRate || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>MIN RATE (INR)*UNIT RATE & SQ. FT.</lable>
    <input
        type="text"
        name="technicalMinRate"
        id="technicalMinRate"
        placeholder=''
        className={styles.input}
        value={formData.technicalMinRate || formData.TechnicalMinRate || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>MAX RATE (INR)*</lable>
    <input
        type="text"
        name="technicalMaxRate"
        id="technicalMaxRate"
        placeholder=''
        className={styles.input}
        value={formData.technicalMaxRate || formData.TechnicalMaxRate || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>MIN RATE (INR)* UNIT RATE & SQ. FT.</lable>
    <input
        type="text"
        name="referrerMinRate"
        id="referrerMinRate"
        placeholder=''
        className={styles.input}
        value={formData.referrerMinRate || formData.ReferrerMinRate || ''}
        onChange={handleChange}
    />
</div>
<div>
    <lable>MAX RATE (INR)*</lable>
    <input
        type="text"
        name="referrerMaxRate"
        id="referrerMaxRate"
        placeholder=''
        className={styles.input}
        value={formData.referrerMaxRate || formData.ReferrerMaxRate || ''}
        onChange={handleChange}
    />
</div>
            </>
        )}

        {/* PAGE 10: Remarks/Observations */}
        {currentPage === 10 && (
            <>
        <div>
            <span>36</span>
            <lable>  PROPERTY VISIT OBSERVATIONS - REMARKS:</lable>
        </div>

        {[1, 2, 3, 4, 5].map(n => (
            <div key={n}>
                <label htmlFor={`Remark${n}`}>Remark {n} :</label>
                <input
                    type="text"
                    id={`Remark${n}`}
                    name={`remark${n}`}
                    list={`Remark${n}List`}
                    value={formData[`remark${n}`] || formData[`Remark${n}`] || ''}
                    onChange={handleChange}
                />
                <datalist id={`Remark${n}List`}>
                    <option value="" />
                    <option value="Address - " />
                    <option value="Area " />
                    <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,  Commencement Certificate, Approved Drawing plan" />
                    <option value="Unit number,Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                </datalist>
            </div>
        ))}

        <div>
            <span>37</span>
            <lable>  CLIMATE RELATED RISKS:</lable>
        </div>

        <div>
            <span>1</span>
            <label htmlFor="climateRisk1">LOCATION IS PRONE TO WHICH CLIMATE RISK? :</label>
            <input
                list="ClimateRiskList"
                name='climateRisk1'
                id='climateRisk1'
                value={formData.climateRisk1 || formData.ClimateRisk1 || ''}
                onChange={handleChange}
            />
            <datalist id="ClimateRiskList">
                <option value="Yes" />
                <option value="No" />
            </datalist>
        </div>

        <div>
            <span>2</span>
            <label htmlFor="majorDisasterEvent">ANY MAJOR DISASTER EVENT SUCH AS EARTHQUAKE, CYCLONE, FLOODS, ETC. IN THE AREA? :</label>
            <input
                list="MajorDisasterList"
                name='majorDisasterEvent'
                id='majorDisasterEvent'
                value={formData.majorDisasterEvent || formData.MajorDisasterEvent || ''}
                onChange={handleChange}
            />
            <datalist id="MajorDisasterList">
                <option value="Yes" />
                <option value="No" />
            </datalist>
        </div>

     <div>
    <span>38</span>
    <lable>REVIEWER - REMARKS</lable>
</div>

<div>
    <lable>1</lable>
    <label htmlFor='requestedFrom'>REVIEWER DECISION :</label>
    <input
        type='text'
        name='requestedFrom'
        id='requestedFrom'
        value={formData.requestedFrom || formData.RequestedFrom || ''}
        onChange={handleChange}
    />
</div>

<div>
    <lable>2</lable>
    <input
        type="text"
        name="reviewerRemark2"
        id="reviewerRemark2"
        placeholder=''
        className={styles.input}
        value={formData.reviewerRemark2 || formData.ReviewerRemark2 || ''}
        onChange={handleChange}
    />
</div>
            </>
        )}

        {/* PAGE 11: Declaration */}
        {currentPage === 11 && (
            <>
        <div>
            <lable>WE HEREBY DECLARE THAT :- </lable>
        </div>

        <div>
            <span>1 </span>
            <p>
                THE PROPERTY WAS INSPECTED BY OUR ENGINEER{' '}
                <input
                    type="text"
                    name="inspectedByEngineer"
                    id="inspectedByEngineer"
                    placeholder=''
                    className={styles.input}
                    value={formData.inspectedByEngineer || formData.InspectedByEngineer || ''}
                    onChange={handleChange}
                />
            </p>
        </div>

        <div>
            <span>2 </span>
            <p>
                REPORT PREPARED BY ENGINEER &apos;ENGG. PANKAJ BAGUL&apos; AND APPROVED BY &apos;ENGG. PANKAJ BAGUL&apos;
            </p>
        </div>

        <div>
            <span>3 </span>
            <p>
                THE INFORMATION FURNISHED ABOVE IS TRUE AND CORRECT TO THE BEST OF OUR KNOWLEDGE AND BELIEF AND TAKES INTO ACCOUNT INFORMATION AND / OR DOCUMENTS SUBMITTED OR SHOWN TO US BY THE CLIENT/BANK.
            </p>
        </div>

        <div>
            <span>4 </span>
            <p>
                THE FAIR MARKET VALUE INDICATED IN THE REPORT IS AN OPINION OF THE VALUE PREVAILING ON THE DATE OF THE SAID REPORT AND IS BASED ON MARKET FEEDBACK ON VALUES OF SIMILAR PROPERTIES. THE CLIENT IS FREE TO OBTAIN OTHER INDEPENDENT OPINIONS ON THE SAME.
            </p>
        </div>

        <div>
            <span>5 </span>
            <p>
                THE FAIR MARKET VALUE OF SUCH PROPERTIES / LOCALITIES MAY INCREASE OR DECREASE, DEPENDING ON THE FUTURE MARKET CONDITIONS AND SCENARIOS.
            </p>
        </div>

        <div>
            <span>6 </span>
            <p>
                THIS REPORT DOES NOT CERTIFY OR CONFIRM ANY OWNERSHIP OR TITLE OF THE PROPERTY THAT HAS BEEN VALUED.
            </p>
        </div>

        <div>
            <span>7 </span>
            <p>
                I HAVE NO DIRECT OR INDIRECT INTEREST IN THE PROPERTY VALUED.
            </p>
        </div>

        <div>
            <span>8 </span>
            <p>
                VALIDITY OF THIS REPORT IS 60 DAYS FROM MENTIONED DATE OF REPORT.
            </p>
        </div>

        <div>
            <label htmlFor="executiveSignatureVisitor">EXECUTIVE SIGNATURE (VISITOR NAME (EMP CODE)):</label>
            <input
                list="ExecutiveSignatureList"
                name='executiveSignatureVisitor'
                id='executiveSignatureVisitor'
                value={formData.executiveSignatureVisitor || formData.ExecutiveSignatureVisitor || ''}
                onChange={handleChange}
            />
            <datalist id="ExecutiveSignatureList">
                <option value="ENGG. PANKAJ BAGUL STEY0327">ENGG. PANKAJ BAGUL STEY0327</option>
            </datalist>
        </div>

        <div>
            <label>VENDOR DIGITAL SIGNATURE(NAME):</label>
        </div>

        <div>
            <label htmlFor="stateName">EXECUTIVE SIGNATURE (VISITOR NAME (EMP CODE)):</label>
            <input
                list="StateName"
                name='stateName'
                id='stateName'
                value={formData.stateName || formData.StateName || ''}
                onChange={handleChange}
            />
            <datalist id="StateName">
                <option value="ENGG. PANKAJ BAGUL STEY0327" />
            </datalist>
        </div>

<div>
    <label htmlFor="vendorDigitalSignature">VENDOR DIGITAL SIGNATURE(NAME)</label>
    <input
        list="VendorDigitalSignatureList"
        name='stateName'
        id='vendorDigitalSignature'
        value={formData.stateName || formData.StateName || ''}
        onChange={handleChange}
    />
    <datalist id="VendorDigitalSignatureList">
        <option value="ENGG. PANKAJ BAGUL STEY0327" />
    </datalist>
</div>

<div>
    <label htmlFor='currentOwnerSellerName'>OWNER NAME :</label>
    <input
        type='text'
        name='currentOwnerSellerName'
        id='currentOwnerSellerName'
        value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ''}
        onChange={handleChange}
    />
</div>
            </>
        )}

{/* PAGE 12: Photo Uploads */}
{currentPage === 12 && (
    <>
<div>
    <p>
        PHOTOGRAPHS(INTERNAL/EXTERNAL/ELECRICITY BILL &amp; APPROACH ROAD PHOTOGRAPH)ONE ADDITIONAL PHOTOGRAPH TO HAVE SELFIE OF VISITING VALUER/ REPRESENTATIVE IN FRONT OF THE PROPERTY. PICTURES CAPTURED FROM GPS MAPS HAVING LAT LONG COORDINATES ARE PREFERABLE.
    </p>
</div>

        <h3>Satellite Map :</h3>
        <label htmlFor="satelliteMap">Upload photo satelite map</label><br />
        <input
            type="file"
            id="satelliteMap"
            className={styles.fileInput}
            name="satelliteMap"
            accept="image/*"
            onChange={(e) => handleImageChange("satelliteMap", e)}
        />
        {(formData.satelliteMap || formData.SatelliteMap) && (
            <div className={styles.imagePreview}>
                <img
                    src={formData.satelliteMap || formData.SatelliteMap}
                    alt="Satellite Map Preview"
                    className={styles.previewImage}
                />
            </div>
        )}

        <h4>PHOTOGRAPHS OF PROPERTY</h4>
        <label htmlFor="hall">Upload photo Hall</label><br />
        <input
            type="file"
            id="hall"
            className={styles.fileInput}
            name="hall"
            accept="image/*"
            onChange={(e) => handleImageChange("hall", e)}
        />
        {(formData.hall || formData.Hall) && (
            <div className={styles.imagePreview}>
                <img
                    src={formData.hall || formData.Hall}
                    alt="Hall Preview"
                    className={styles.previewImage}
                />
            </div>
        )}
        <br />
  <label htmlFor="kitchen">Upload photo Kichen :</label><br />
<input
    type="file"
    id="kitchen"
    className={styles.fileInput}
    name="kitchen"
    accept="image/*"
    onChange={(e) => handleImageChange("kitchen", e)}
/>
{(formData.kitchen || formData.Kitchen) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.kitchen || formData.Kitchen}
            alt="Kitchen Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="bedroom">Upload photo Bedroom :</label><br />
<input
    type="file"
    id="bedroom"
    className={styles.fileInput}
    name="bedroom"
    accept="image/*"
    onChange={(e) => handleImageChange("bedroom", e)}
/>
{(formData.bedroom || formData.Bedroom) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.bedroom || formData.Bedroom}
            alt="Bedroom Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="otherRoom">Upload photo other room :</label><br />
<input
    type="file"
    id="otherRoom"
    className={styles.fileInput}
    name="otherRoom"
    accept="image/*"
    onChange={(e) => handleImageChange("otherRoom", e)}
/>
{(formData.otherRoom || formData.OtherRoom) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.otherRoom || formData.OtherRoom}
            alt="Other Room Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="otherPhoto">Upload photo other photo :</label><br />
<input
    type="file"
    id="otherPhoto"
    className={styles.fileInput}
    name="otherPhoto"
    accept="image/*"
    onChange={(e) => handleImageChange("otherPhoto", e)}
/>
{(formData.otherPhoto || formData.OtherPhoto) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.otherPhoto || formData.OtherPhoto}
            alt="Other Photo Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="externalPhoto">Upload photo external photo :</label><br />
<input
    type="file"
    id="externalPhoto"
    className={styles.fileInput}
    name="externalPhoto"
    accept="image/*"
    onChange={(e) => handleImageChange("externalPhoto", e)}
/>
{(formData.externalPhoto || formData.ExternalPhoto) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.externalPhoto || formData.ExternalPhoto}
            alt="External Photo Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="frontSite">Upload photo front site :</label><br />
<input
    type="file"
    id="frontSite"
    className={styles.fileInput}
    name="frontSite"
    accept="image/*"
    onChange={(e) => handleImageChange("frontSite", e)}
/>
{(formData.frontSite || formData.FrontSite) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.frontSite || formData.FrontSite}
            alt="Front Site Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />
<label htmlFor="roadSite">Upload photo road site :</label><br />
<input
    type="file"
    id="roadSite"
    className={styles.fileInput}
    name="roadSite"
    accept="image/*"
    onChange={(e) => handleImageChange("roadSite", e)}
/>
{(formData.roadSite || formData.RoadSite) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.roadSite || formData.RoadSite}
            alt="Road Site Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="selfieWithProperty">Upload photo selfie with property :</label><br />
<input
    type="file"
    id="selfieWithProperty"
    name="selfieWithProperty"
    accept="image/*"
    className={styles.fileInput}
    onChange={(e) => handleImageChange("selfieWithProperty", e)}
/>
{(formData.selfieWithProperty || formData.SelfieWithProperty) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.selfieWithProperty || formData.SelfieWithProperty}
            alt="Selfie with Property Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

<label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label><br />
<input
    type="file"
    id="selfieWithPerson"
    className={styles.fileInput}
    name="selfieWithPerson"
    accept="image/*"
    onChange={(e) => handleImageChange("selfieWithPerson", e)}
/>
{(formData.selfieWithPerson || formData.SelfieWithPerson) && (
    <div className={styles.imagePreview}>
        <img
            src={formData.selfieWithPerson || formData.SelfieWithPerson}
            alt="Selfie with Person Preview"
            className={styles.previewImage}
        />
    </div>
)}
<br />

</>
)}

</div>
{/* End of Page Content */}

{/* Navigation Buttons */}
<div className={styles.navigationButtons}>
    <button
        type="button"
        onClick={handlePrevPage}
        disabled={currentPage === 1}
        className={`${styles.navBtn} ${styles.prevBtn}`}
    >
        ← Previous
    </button>

    <div className={styles.submitRow}>
        <button
            type="button"
            className={styles.saveDraftBtn}
            onClick={handleSaveDraft}
            disabled={isSaving || isUploading}
        >
            {isSaving ? "Saving..." : "Save Draft"}
        </button>
        {currentPage === totalPages && (
            <button
                type="submit"
                className={styles.submitBtn}
                disabled={isUploading || isSaving}
            >
                {isUploading ? "Submitting..." : "Submit"}
            </button>
        )}
    </div>

    <button
        type="button"
        onClick={handleNextPage}
        disabled={currentPage === totalPages}
        className={`${styles.navBtn} ${styles.nextBtn}`}
    >
        Next →
    </button>
</div>

{saveMessage && (
    <div className={styles.saveMessage}>
        {saveMessage}
    </div>
)}

</form>

</div>
)
}
                    

